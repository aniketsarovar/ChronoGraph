"""SQLite event CRUD, filtering, and idempotent synthetic sample seeding."""

import json
from typing import Any, Dict, List, Optional, Tuple

from app.core.config import PROJECT_ROOT
from app.core.database import get_db_connection
from app.schemas.events import EventCreate, EventUpdate

SAMPLE_EVENTS_PATH = PROJECT_ROOT / "sample_data" / "sample_events.json"


def _row_to_event(row: Any) -> Dict[str, Any]:
    raw_meta = row["metadata_json"] or "{}"
    try:
        metadata = json.loads(raw_meta)
    except json.JSONDecodeError:
        metadata = {}
    return {
        "id": row["id"],
        "timestamp": row["timestamp"],
        "event_type": row["event_type"],
        "actor": row["actor"],
        "action": row["action"],
        "target": row["target"],
        "device": row["device"],
        "ip_address": row["ip_address"],
        "application": row["application"],
        "severity": row["severity"],
        "metadata": metadata,
        "is_synthetic": bool(row["is_synthetic"]),
        "created_at": row["created_at"],
    }


def list_events(
    *,
    search: Optional[str] = None,
    actor: Optional[str] = None,
    event_type: Optional[str] = None,
    severity: Optional[str] = None,
    from_ts: Optional[str] = None,
    to_ts: Optional[str] = None,
    limit: int = 100,
    offset: int = 0,
    order: str = "asc",
) -> Tuple[List[Dict[str, Any]], int]:
    clauses: List[str] = []
    params: List[Any] = []

    if search:
        term = f"%{search.strip()}%"
        clauses.append(
            "(id LIKE ? OR actor LIKE ? OR action LIKE ? OR target LIKE ? OR COALESCE(device,'') LIKE ? OR COALESCE(ip_address,'') LIKE ?)"
        )
        params.extend([term, term, term, term, term, term])
    if actor:
        clauses.append("actor = ?")
        params.append(actor.strip())
    if event_type:
        clauses.append("event_type = ?")
        params.append(event_type.strip())
    if severity:
        clauses.append("severity = ?")
        params.append(severity.strip())
    if from_ts:
        clauses.append("timestamp >= ?")
        params.append(from_ts.strip())
    if to_ts:
        clauses.append("timestamp <= ?")
        params.append(to_ts.strip())

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    sort_dir = "DESC" if order.lower() == "desc" else "ASC"

    conn = get_db_connection()
    try:
        total_row = conn.execute(
            f"SELECT COUNT(*) AS total FROM events {where_sql}",
            params,
        ).fetchone()
        total = int(total_row["total"]) if total_row else 0

        rows = conn.execute(
            f"""
            SELECT * FROM events
            {where_sql}
            ORDER BY timestamp {sort_dir}, id {sort_dir}
            LIMIT ? OFFSET ?
            """,
            [*params, limit, offset],
        ).fetchall()
        return [_row_to_event(r) for r in rows], total
    finally:
        conn.close()


def get_all_events() -> List[Dict[str, Any]]:
    items, _ = list_events(limit=10_000, offset=0, order="asc")
    return items


def get_event_by_id(event_id: str) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    try:
        row = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        return _row_to_event(row) if row else None
    finally:
        conn.close()


def create_event(payload: EventCreate) -> Dict[str, Any]:
    conn = get_db_connection()
    try:
        conn.execute(
            """
            INSERT INTO events (
                id, timestamp, event_type, actor, action, target,
                device, ip_address, application, severity, metadata_json, is_synthetic
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.event_id,
                payload.timestamp,
                payload.event_type,
                payload.actor,
                payload.action,
                payload.target,
                payload.device,
                payload.ip_address,
                payload.application,
                payload.severity,
                json.dumps(payload.metadata, ensure_ascii=False),
                1 if payload.is_synthetic else 0,
            ),
        )
        conn.commit()
    finally:
        conn.close()
    return get_event_by_id(payload.event_id)  # type: ignore[return-value]


def update_event(event_id: str, payload: EventUpdate) -> Optional[Dict[str, Any]]:
    existing = get_event_by_id(event_id)
    if not existing:
        return None

    data = payload.model_dump(exclude_unset=True)
    if not data:
        return existing

    fields: List[str] = []
    values: List[Any] = []
    for key, value in data.items():
        if key == "metadata":
            fields.append("metadata_json = ?")
            values.append(json.dumps(value, ensure_ascii=False))
        elif key == "is_synthetic":
            fields.append("is_synthetic = ?")
            values.append(1 if value else 0)
        else:
            fields.append(f"{key} = ?")
            values.append(value)

    values.append(event_id)
    conn = get_db_connection()
    try:
        conn.execute(
            f"UPDATE events SET {', '.join(fields)} WHERE id = ?",
            values,
        )
        conn.commit()
    finally:
        conn.close()
    return get_event_by_id(event_id)


def delete_event(event_id: str) -> bool:
    conn = get_db_connection()
    try:
        cursor = conn.execute("DELETE FROM events WHERE id = ?", (event_id,))
        conn.commit()
        return cursor.rowcount > 0
    finally:
        conn.close()


def seed_sample_events() -> Dict[str, Any]:
    """Idempotently load sample_data/sample_events.json into SQLite."""
    if not SAMPLE_EVENTS_PATH.exists():
        raise FileNotFoundError(f"Sample dataset not found: {SAMPLE_EVENTS_PATH}")

    records = json.loads(SAMPLE_EVENTS_PATH.read_text(encoding="utf-8"))
    inserted = 0
    skipped = 0

    conn = get_db_connection()
    try:
        for item in records:
            ev_id = item["event_id"]
            exists = conn.execute("SELECT 1 FROM events WHERE id = ?", (ev_id,)).fetchone()
            if exists:
                skipped += 1
                continue
            conn.execute(
                """
                INSERT INTO events (
                    id, timestamp, event_type, actor, action, target,
                    device, ip_address, application, severity, metadata_json, is_synthetic
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    ev_id,
                    item["timestamp"],
                    item["event_type"],
                    item["actor"],
                    item["action"],
                    item["target"],
                    item.get("device"),
                    item.get("ip_address"),
                    item.get("application"),
                    item.get("severity", "low"),
                    json.dumps(item.get("metadata") or {}, ensure_ascii=False),
                    1,
                ),
            )
            inserted += 1
        conn.commit()
        total_row = conn.execute("SELECT COUNT(*) AS total FROM events").fetchone()
        total = int(total_row["total"]) if total_row else 0
    finally:
        conn.close()

    return {
        "inserted": inserted,
        "skipped_duplicates": skipped,
        "total_events": total,
        "source_file": "sample_data/sample_events.json",
        "is_synthetic": True,
    }
