"""Smoke tests for FastAPI backend and SQLite initialization."""

from fastapi.testclient import TestClient

from app.core import config
from app.core.database import init_db
from app.main import create_app


def _make_client(tmp_path, monkeypatch) -> TestClient:
    db_file = tmp_path / "test_chronograph.db"
    monkeypatch.setenv("SQLITE_DB_PATH", str(db_file))
    monkeypatch.setenv("CHROMA_PERSIST_DIR", str(tmp_path / "chroma_test"))
    monkeypatch.setenv("LLM_PROVIDER", "demo")
    monkeypatch.setenv("DEMO_MODE", "true")
    config.get_settings.cache_clear()
    init_db(db_file)
    return TestClient(create_app())


def test_root_endpoint(tmp_path, monkeypatch):
    client = _make_client(tmp_path, monkeypatch)
    response = client.get("/")
    assert response.status_code == 200
    payload = response.json()
    assert payload["name"] == "ChronoGraph"
    assert payload["health"] == "/api/health"
    assert payload["demo_mode"] is True


def test_health_endpoint_reports_sqlite_and_pending_services(tmp_path, monkeypatch):
    client = _make_client(tmp_path, monkeypatch)
    response = client.get("/api/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["demo_mode"] is True
    assert payload["services"]["sqlite"]["status"] == "connected"
    assert payload["services"]["sqlite"]["tables"] == {
        "users": 0,
        "events": 0,
        "investigations": 0,
        "documents": 0,
        "audit_logs": 0,
        "chat_sessions": 0,
        "chat_messages": 0,
        "anomaly_alerts": 0,
    }
    assert payload["services"]["neo4j"]["status"] == "local_graph_fallback"
    assert payload["services"]["chromadb"]["backend"] in ("chromadb", "local_lexical_fallback")
    assert payload["services"]["llm"]["status"] == "demo_mode"
