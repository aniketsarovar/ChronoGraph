"""Tests for Feature 4 — Smart Anomaly Detection Engine."""

from fastapi.testclient import TestClient

from app.core import config
from app.core.database import init_db
from app.main import create_app


def _make_client(tmp_path, monkeypatch) -> TestClient:
    db_file = tmp_path / "test_anomalies.db"
    monkeypatch.setenv("SQLITE_DB_PATH", str(db_file))
    monkeypatch.setenv("CHROMA_PERSIST_DIR", str(tmp_path / "chroma_anom"))
    monkeypatch.setenv("SECRET_KEY", "test-only-anomaly-signing-key-123456")
    monkeypatch.setenv("LLM_PROVIDER", "demo")
    monkeypatch.setenv("DEMO_MODE", "true")
    config.get_settings.cache_clear()
    init_db(db_file)
    return TestClient(create_app())


def _auth_headers(client: TestClient) -> dict:
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "SOC Reviewer",
            "email": "soc@example.invalid",
            "password": "ReviewerPassword!123",
        },
    )
    assert res.status_code == 201
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_anomaly_scan_empty_and_normal_events_not_flagged(tmp_path, monkeypatch):
    client = _make_client(tmp_path, monkeypatch)
    headers = _auth_headers(client)

    # Empty scan returns 0 alerts honestly
    empty_scan = client.post("/api/anomalies/scan", headers=headers)
    assert empty_scan.status_code == 200
    assert empty_scan.json()["created_alerts"] == 0
    assert empty_scan.json()["baseline"]["sufficient"] is False

    # Normal daytime login & single benign read must not trigger alerts
    for ev in (
        {
            "event_id": "EVT-N01",
            "timestamp": "2026-11-15T10:00:00Z",
            "event_type": "auth",
            "actor": "normal.user",
            "action": "login_success",
            "target": "vpn-gateway-01",
            "severity": "low",
        },
        {
            "event_id": "EVT-N02",
            "timestamp": "2026-11-15T10:15:00Z",
            "event_type": "file_access",
            "actor": "normal.user",
            "action": "file_read",
            "target": "/docs/handbook.pdf",
            "severity": "low",
        },
    ):
        assert client.post("/api/events", headers=headers, json=ev).status_code == 201

    scan = client.post("/api/anomalies/scan", headers=headers)
    assert scan.status_code == 200
    assert scan.json()["created_alerts"] == 0


def test_anomaly_scan_deduplicates_and_updates_status(tmp_path, monkeypatch):
    client = _make_client(tmp_path, monkeypatch)

    # Unauthenticated scan rejected
    assert client.post("/api/anomalies/scan").status_code == 401

    headers = _auth_headers(client)
    assert client.post("/api/events/seed", headers=headers).status_code == 200

    first_scan = client.post("/api/anomalies/scan", headers=headers)
    assert first_scan.status_code == 200
    created_count = first_scan.json()["created_alerts"]
    assert created_count >= 4
    assert first_scan.json()["baseline"]["sufficient"] is False

    # Re-scanning creates zero duplicates
    second_scan = client.post("/api/anomalies/scan", headers=headers)
    assert second_scan.status_code == 200
    assert second_scan.json()["created_alerts"] == 0
    assert second_scan.json()["skipped_duplicates"] == created_count

    # Listing returns summary & items
    listing = client.get("/api/anomalies")
    assert listing.status_code == 200
    data = listing.json()
    assert data["summary"]["total"] == created_count
    assert data["summary"]["high"] >= 1
    first_alert_id = data["items"][0]["id"]

    # Unauthenticated status update rejected
    assert (
        client.patch(
            f"/api/anomalies/{first_alert_id}/status",
            json={"status": "confirmed"},
        ).status_code
        == 401
    )

    # Update alert status to confirmed & verify persistence + audit log
    upd = client.patch(
        f"/api/anomalies/{first_alert_id}/status",
        headers=headers,
        json={"status": "confirmed", "reviewer_note": "Verified against synthetic DLP log"},
    )
    assert upd.status_code == 200
    assert upd.json()["status"] == "confirmed"
    assert upd.json()["reviewed_by"] == "soc@example.invalid"

    # Audit log contains scan & confirm events
    logs = client.get("/api/auth/audit-logs", headers=headers).json()
    actions = [entry["action"] for entry in logs]
    assert "anomaly_scan_completed" in actions
    assert "anomaly_confirmed" in actions
