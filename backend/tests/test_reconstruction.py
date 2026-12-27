"""Tests for Feature 1 — AI Incident Reconstruction."""

from fastapi.testclient import TestClient

from app.core import config
from app.core.database import init_db
from app.main import create_app


def _make_client(tmp_path, monkeypatch) -> TestClient:
    db_file = tmp_path / "test_reconstruction.db"
    monkeypatch.setenv("SQLITE_DB_PATH", str(db_file))
    monkeypatch.setenv("SECRET_KEY", "test-only-reconstruction-signing-key-123456")
    monkeypatch.setenv("LLM_PROVIDER", "demo")
    monkeypatch.setenv("DEMO_MODE", "true")
    config.get_settings.cache_clear()
    init_db(db_file)
    return TestClient(create_app())


def _seed(client: TestClient):
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Forensic Lead",
            "email": "lead@example.invalid",
            "password": "LeadPassword!123",
        },
    )
    headers = {"Authorization": f"Bearer {res.json()['access_token']}"}
    assert client.post("/api/events/seed", headers=headers).status_code == 200


def test_reconstruction_empty_database(tmp_path, monkeypatch):
    client = _make_client(tmp_path, monkeypatch)
    res = client.get("/api/reconstruction")
    assert res.status_code == 200
    data = res.json()
    assert data["total_events_analyzed"] == 0
    assert data["incident_count"] == 0
    assert data["items"] == []
    assert data["demo_mode"] is True


def test_reconstruction_clusters_and_cites_seeded_events(tmp_path, monkeypatch):
    client = _make_client(tmp_path, monkeypatch)
    _seed(client)

    listing = client.get("/api/reconstruction")
    assert listing.status_code == 200
    payload = listing.json()
    assert payload["total_events_analyzed"] == 12
    assert payload["incident_count"] >= 1
    assert payload["graph_backend"] == "local_sqlite_fallback"

    incident_id = payload["items"][0]["incident_id"]
    detail_res = client.get(f"/api/reconstruction/{incident_id}")
    assert detail_res.status_code == 200
    detail = detail_res.json()

    assert detail["summary"]["mode"] == "demo_mode"
    assert detail["risk"]["level"] == "High"
    assert detail["event_count"] == 12
    assert detail["is_synthetic"] is True

    # Strict chronology & no invented event IDs
    event_ids = [ev["id"] for ev in detail["timeline"]]
    assert event_ids == sorted(event_ids)
    assert "EVT-1007" in event_ids
    assert "EVT-1008" in event_ids

    # Before / During / After phases partition all events cleanly
    phase_total = (
        len(detail["phases"]["before"])
        + len(detail["phases"]["during"])
        + len(detail["phases"]["after"])
    )
    assert phase_total == detail["event_count"]

    # Confirmed evidence matches timeline 1:1
    assert len(detail["confirmed_evidence"]) == detail["event_count"]
    assert all(e["source"] == "sqlite:events" for e in detail["confirmed_evidence"])


def test_reconstruction_missing_incident_returns_404(tmp_path, monkeypatch):
    client = _make_client(tmp_path, monkeypatch)
    res = client.get("/api/reconstruction/INC-DOES-NOT-EXIST")
    assert res.status_code == 404
