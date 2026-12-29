"""Tests for Feature 3 — AI Investigation Copilot (Temporal GraphRAG)."""

from fastapi.testclient import TestClient

from app.core import config
from app.core.database import init_db
from app.main import create_app


def _make_client(tmp_path, monkeypatch) -> TestClient:
    db_file = tmp_path / "test_copilot.db"
    monkeypatch.setenv("SQLITE_DB_PATH", str(db_file))
    monkeypatch.setenv("CHROMA_PERSIST_DIR", str(tmp_path / "chroma_copilot"))
    monkeypatch.setenv("SECRET_KEY", "test-only-copilot-signing-key-123456")
    monkeypatch.setenv("LLM_PROVIDER", "demo")
    monkeypatch.setenv("DEMO_MODE", "true")
    config.get_settings.cache_clear()
    init_db(db_file)
    return TestClient(create_app())


def _auth_headers(client: TestClient) -> dict:
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Copilot Analyst",
            "email": "copilot@example.invalid",
            "password": "CopilotPassword!123",
        },
    )
    assert res.status_code == 201
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_copilot_empty_database_refuses_to_invent(tmp_path, monkeypatch):
    client = _make_client(tmp_path, monkeypatch)
    res = client.post(
        "/api/copilot/ask",
        json={"question": "Who accessed Q4_vendor_contracts.pdf?"},
    )
    assert res.status_code == 200
    payload = res.json()
    assert payload["insufficient_evidence"] is True
    assert payload["citations"] == []
    assert "insufficient evidence" in payload["answer"].lower()


def test_copilot_answers_with_citations_and_persists_history(tmp_path, monkeypatch):
    client = _make_client(tmp_path, monkeypatch)
    headers = _auth_headers(client)

    # Protected endpoints enforce auth
    assert client.post("/api/copilot/index").status_code == 401
    assert client.post("/api/copilot/sessions", json={"title": "Case A"}).status_code == 401

    # Seed events & create chat session
    assert client.post("/api/events/seed", headers=headers).status_code == 200
    session_res = client.post(
        "/api/copilot/sessions",
        headers=headers,
        json={"title": "Payroll Investigation"},
    )
    assert session_res.status_code == 201
    session_id = session_res.json()["id"]

    # Question 1: specific file access
    q1 = client.post(
        "/api/copilot/ask",
        json={
            "session_id": session_id,
            "question": "Who accessed Q4_vendor_contracts.pdf?",
        },
    )
    assert q1.status_code == 200
    d1 = q1.json()
    assert d1["insufficient_evidence"] is False
    assert "a.kulkarni" in d1["answer"]
    assert any(c["event_id"] == "EVT-1005" for c in d1["citations"])

    # Question 2: temporal before lookup
    q2 = client.post(
        "/api/copilot/ask",
        json={
            "session_id": session_id,
            "question": "What happened before EVT-1007?",
        },
    )
    assert q2.status_code == 200
    d2 = q2.json()
    assert d2["insufficient_evidence"] is False
    assert "EVT-1006" in d2["answer"]

    # Question 3: global summary
    q3 = client.post(
        "/api/copilot/ask",
        json={
            "session_id": session_id,
            "question": "Summarize this investigation",
        },
    )
    assert q3.status_code == 200
    assert "a.kulkarni" in q3.json()["answer"]

    # Question 4: unrelated entity returns explicit insufficient evidence
    q4 = client.post(
        "/api/copilot/ask",
        json={
            "session_id": session_id,
            "question": "Who deleted zzz_nonexistent_secret_2099.pdf?",
        },
    )
    assert q4.status_code == 200
    assert q4.json()["insufficient_evidence"] is True
    assert q4.json()["citations"] == []

    # History persisted (4 user + 4 assistant = 8 messages)
    hist = client.get(f"/api/copilot/sessions/{session_id}")
    assert hist.status_code == 200
    assert len(hist.json()["messages"]) == 8

    # Delete session works
    deleted = client.delete(f"/api/copilot/sessions/{session_id}", headers=headers)
    assert deleted.status_code == 200
    assert client.get(f"/api/copilot/sessions/{session_id}").status_code == 404
