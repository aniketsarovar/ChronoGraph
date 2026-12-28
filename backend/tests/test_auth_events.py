"""Tests for JWT authentication, audit logs, and Events CRUD/seed APIs."""

from fastapi.testclient import TestClient

from app.core import config
from app.core.database import init_db
from app.main import create_app


def _make_client(tmp_path, monkeypatch) -> TestClient:
    db_file = tmp_path / "test_auth_events.db"
    monkeypatch.setenv("SQLITE_DB_PATH", str(db_file))
    monkeypatch.setenv("SECRET_KEY", "test-only-ephemeral-signing-key-value-123456")
    monkeypatch.setenv("LLM_PROVIDER", "demo")
    monkeypatch.setenv("DEMO_MODE", "true")
    config.get_settings.cache_clear()
    init_db(db_file)
    return TestClient(create_app())


def _register_and_headers(client: TestClient, email="analyst@example.invalid"):
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test Analyst",
            "email": email,
            "password": "StrongPassword!123",
        },
    )
    assert res.status_code == 201
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}, res.json()["user"]


def test_auth_register_login_me_and_logout(tmp_path, monkeypatch):
    client = _make_client(tmp_path, monkeypatch)

    # Protected route rejects unauthenticated access
    assert client.get("/api/auth/me").status_code == 401

    headers, user = _register_and_headers(client)
    assert user["email"] == "analyst@example.invalid"

    # Duplicate registration rejected
    dup = client.post(
        "/api/auth/register",
        json={
            "full_name": "Duplicate User",
            "email": "analyst@example.invalid",
            "password": "AnotherPassword!123",
        },
    )
    assert dup.status_code == 409

    # Wrong password rejected
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "analyst@example.invalid", "password": "wrong"},
    )
    assert bad_login.status_code == 401

    # Valid login works
    good_login = client.post(
        "/api/auth/login",
        json={"email": "analyst@example.invalid", "password": "StrongPassword!123"},
    )
    assert good_login.status_code == 200

    # /me returns authenticated user
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "analyst@example.invalid"

    # Logout succeeds & audit logs recorded
    out = client.post("/api/auth/logout", headers=headers)
    assert out.status_code == 200
    logs = client.get("/api/auth/audit-logs", headers=headers)
    assert logs.status_code == 200
    actions = [entry["action"] for entry in logs.json()]
    assert "user_registered" in actions
    assert "login_failed" in actions
    assert "login_success" in actions
    assert "logout" in actions


def test_events_seed_idempotent_and_crud(tmp_path, monkeypatch):
    client = _make_client(tmp_path, monkeypatch)

    # Unauthenticated mutation rejected
    assert client.post("/api/events/seed").status_code == 401

    headers, _ = _register_and_headers(client)

    # First seed inserts all 12 synthetic events
    seed1 = client.post("/api/events/seed", headers=headers)
    assert seed1.status_code == 200
    assert seed1.json()["inserted"] == 12
    assert seed1.json()["skipped_duplicates"] == 0

    # Second seed skips duplicates cleanly
    seed2 = client.post("/api/events/seed", headers=headers)
    assert seed2.status_code == 200
    assert seed2.json()["inserted"] == 0
    assert seed2.json()["skipped_duplicates"] == 12

    # Filtering works
    filtered = client.get("/api/events", params={"severity": "critical"})
    assert filtered.status_code == 200
    assert filtered.json()["total"] == 2

    # Temporal graph endpoint derives nodes and FOLLOWED_BY edges from SQLite events
    graph_res = client.get("/api/events/graph")
    assert graph_res.status_code == 200
    graph_data = graph_res.json()
    assert graph_data["total_events"] == 12
    assert graph_data["node_count"] > 12
    relations = {edge["relation"] for edge in graph_data["edges"]}
    assert "PERFORMED" in relations
    assert "FOLLOWED_BY" in relations

    # Filtered graph respects event_type
    alert_graph = client.get("/api/events/graph", params={"event_type": "alert"})
    assert alert_graph.status_code == 200
    assert alert_graph.json()["included_events"] == 2

    # Create, update, delete event
    created = client.post(
        "/api/events",
        headers=headers,
        json={
            "event_id": "EVT-9001",
            "timestamp": "2026-11-15T10:00:00Z",
            "event_type": "file_access",
            "actor": "rahul.demo",
            "action": "file_edit",
            "target": "/shared/demo/report.pdf",
            "severity": "medium",
            "is_synthetic": True,
        },
    )
    assert created.status_code == 201

    updated = client.put(
        "/api/events/EVT-9001",
        headers=headers,
        json={"severity": "high"},
    )
    assert updated.status_code == 200
    assert updated.json()["severity"] == "high"

    deleted = client.delete("/api/events/EVT-9001", headers=headers)
    assert deleted.status_code == 200
    assert client.get("/api/events/EVT-9001").status_code == 404
