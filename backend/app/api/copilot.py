"""Feature 3 — AI Investigation Copilot REST API endpoints."""

import json
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.core.config import get_settings
from app.core.database import get_db_connection
from app.core.security import get_current_user, record_audit_log
from app.rag.copilot import answer_question
from app.rag.vector_store import get_vector_status, index_events
from app.services import events_service

router = APIRouter(prefix="/copilot", tags=["AI Investigation Copilot"])


class CreateSessionRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=120)
    investigation_id: Optional[str] = Field(default=None, max_length=64)


class AskRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=1000)
    session_id: Optional[str] = Field(default=None, max_length=64)
    investigation_id: Optional[str] = Field(default=None, max_length=64)


def _load_session_messages(session_id: str) -> List[dict]:
    conn = get_db_connection()
    try:
        rows = conn.execute(
            """
            SELECT id, session_id, role, content, mode, citations_json, entities_json,
                   insufficient_evidence, created_at
            FROM chat_messages
            WHERE session_id = ?
            ORDER BY id ASC
            """,
            (session_id,),
        ).fetchall()
    finally:
        conn.close()

    items: List[dict] = []
    for row in rows:
        items.append(
            {
                "id": row["id"],
                "session_id": row["session_id"],
                "role": row["role"],
                "content": row["content"],
                "mode": row["mode"],
                "citations": json.loads(row["citations_json"] or "[]"),
                "entities": json.loads(row["entities_json"] or "{}"),
                "insufficient_evidence": bool(row["insufficient_evidence"]),
                "created_at": row["created_at"],
            }
        )
    return items


@router.get("/status")
def copilot_status():
    settings = get_settings()
    return {
        "demo_mode": settings.is_demo_mode,
        "llm_provider": settings.llm_provider,
        "vector_store": get_vector_status(),
        "graph_backend": "local_sqlite_fallback",
    }


@router.get("/investigations")
def list_investigations():
    """Return existing SQLite investigations for context selection."""
    conn = get_db_connection()
    try:
        rows = conn.execute(
            """
            SELECT id, title, description, status, created_by, created_at
            FROM investigations
            ORDER BY updated_at DESC
            """
        ).fetchall()
        return {"items": [dict(r) for r in rows]}
    finally:
        conn.close()


@router.post("/index")
def index_sqlite_events(current_user: dict = Depends(get_current_user)):
    """Upsert all persisted SQLite events into the vector store."""
    events = events_service.get_all_events()
    result = index_events(events)
    record_audit_log(
        action="copilot_events_indexed",
        resource_type="vector_store",
        resource_id=result["backend"],
        actor_email=current_user["email"],
        details={"indexed": result["indexed"], "total_indexed": result["total_indexed"]},
    )
    return result


@router.get("/sessions")
def list_sessions(
    investigation_id: Optional[str] = Query(default=None, max_length=64),
):
    conn = get_db_connection()
    try:
        if investigation_id:
            rows = conn.execute(
                """
                SELECT s.id, s.title, s.investigation_id, s.created_by, s.created_at, s.updated_at,
                       COUNT(m.id) AS message_count
                FROM chat_sessions s
                LEFT JOIN chat_messages m ON m.session_id = s.id
                WHERE s.investigation_id = ?
                GROUP BY s.id
                ORDER BY s.updated_at DESC
                """,
                (investigation_id,),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT s.id, s.title, s.investigation_id, s.created_by, s.created_at, s.updated_at,
                       COUNT(m.id) AS message_count
                FROM chat_sessions s
                LEFT JOIN chat_messages m ON m.session_id = s.id
                GROUP BY s.id
                ORDER BY s.updated_at DESC
                """
            ).fetchall()
        return {"items": [dict(r) for r in rows]}
    finally:
        conn.close()


@router.post("/sessions", status_code=status.HTTP_201_CREATED)
def create_session(
    payload: CreateSessionRequest,
    current_user: dict = Depends(get_current_user),
):
    session_id = f"CHAT-{uuid.uuid4().hex[:8].upper()}"
    conn = get_db_connection()
    try:
        conn.execute(
            """
            INSERT INTO chat_sessions (id, title, investigation_id, created_by)
            VALUES (?, ?, ?, ?)
            """,
            (
                session_id,
                payload.title.strip(),
                payload.investigation_id or None,
                current_user["email"],
            ),
        )
        conn.commit()
        row = conn.execute(
            "SELECT id, title, investigation_id, created_by, created_at, updated_at FROM chat_sessions WHERE id = ?",
            (session_id,),
        ).fetchone()
    finally:
        conn.close()

    record_audit_log(
        action="chat_session_created",
        resource_type="chat_session",
        resource_id=session_id,
        actor_email=current_user["email"],
    )
    return {**dict(row), "message_count": 0}


@router.get("/sessions/{session_id}")
def get_session(session_id: str):
    conn = get_db_connection()
    try:
        row = conn.execute(
            "SELECT id, title, investigation_id, created_by, created_at, updated_at FROM chat_sessions WHERE id = ?",
            (session_id,),
        ).fetchone()
    finally:
        conn.close()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Chat session '{session_id}' not found.",
        )

    return {
        **dict(row),
        "messages": _load_session_messages(session_id),
    }


@router.delete("/sessions/{session_id}")
def delete_session(
    session_id: str,
    current_user: dict = Depends(get_current_user),
):
    conn = get_db_connection()
    try:
        cursor = conn.execute("DELETE FROM chat_sessions WHERE id = ?", (session_id,))
        conn.commit()
        deleted = cursor.rowcount > 0
    finally:
        conn.close()

    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Chat session '{session_id}' not found.",
        )

    record_audit_log(
        action="chat_session_deleted",
        resource_type="chat_session",
        resource_id=session_id,
        actor_email=current_user["email"],
    )
    return {"deleted": True, "session_id": session_id}


@router.post("/ask")
def ask_copilot(payload: AskRequest):
    question = payload.question.strip()
    if len(question) < 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Question must be at least 2 characters.",
        )

    # Optionally scope to events linked to an investigation
    events = events_service.get_all_events()
    if payload.investigation_id:
        conn = get_db_connection()
        try:
            linked_rows = conn.execute(
                "SELECT event_id FROM investigation_events WHERE investigation_id = ?",
                (payload.investigation_id,),
            ).fetchall()
            linked_ids = {r["event_id"] for r in linked_rows}
        finally:
            conn.close()
        if linked_ids:
            events = [ev for ev in events if ev["id"] in linked_ids]

    history: List[dict] = []
    if payload.session_id:
        conn = get_db_connection()
        try:
            exists = conn.execute(
                "SELECT 1 FROM chat_sessions WHERE id = ?",
                (payload.session_id,),
            ).fetchone()
        finally:
            conn.close()
        if not exists:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Chat session '{payload.session_id}' not found.",
            )
        history = _load_session_messages(payload.session_id)

    result = answer_question(
        question=question,
        events=events,
        history=[{"role": m["role"], "content": m["content"]} for m in history],
    )

    if payload.session_id:
        conn = get_db_connection()
        try:
            conn.execute(
                """
                INSERT INTO chat_messages (session_id, role, content, mode)
                VALUES (?, 'user', ?, 'user')
                """,
                (payload.session_id, question),
            )
            conn.execute(
                """
                INSERT INTO chat_messages (
                    session_id, role, content, mode, citations_json, entities_json, insufficient_evidence
                ) VALUES (?, 'assistant', ?, ?, ?, ?, ?)
                """,
                (
                    payload.session_id,
                    result["answer"],
                    result["mode"],
                    json.dumps(result["citations"], ensure_ascii=False),
                    json.dumps(result["entities"], ensure_ascii=False),
                    1 if result["insufficient_evidence"] else 0,
                ),
            )
            conn.execute(
                "UPDATE chat_sessions SET updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = ?",
                (payload.session_id,),
            )
            conn.commit()
        finally:
            conn.close()

    return {
        "session_id": payload.session_id,
        "question": question,
        **result,
    }
