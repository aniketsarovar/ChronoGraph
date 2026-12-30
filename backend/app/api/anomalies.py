"""Feature 4 — Smart Anomaly Detection REST API endpoints."""

from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.core.security import get_current_user, record_audit_log
from app.services import anomaly_service, events_service

router = APIRouter(prefix="/anomalies", tags=["Anomaly Detection"])

AlertStatus = Literal["open", "reviewed", "confirmed", "dismissed"]


class UpdateAlertStatusRequest(BaseModel):
    status: AlertStatus
    reviewer_note: str = Field(default="", max_length=500)


@router.get("")
def list_anomalies(
    status: Optional[str] = Query(default=None, max_length=32),
    risk_level: Optional[str] = Query(default=None, max_length=16),
    search: Optional[str] = Query(default=None, max_length=120),
):
    events = events_service.get_all_events()
    data = anomaly_service.list_alerts(
        status=status,
        risk_level=risk_level,
        search=search,
    )
    baseline = anomaly_service._baseline_status(events)
    return {
        "baseline": baseline,
        **data,
    }


@router.post("/scan")
def run_anomaly_scan(current_user: dict = Depends(get_current_user)):
    """Execute documented anomaly detection rules and store deduplicated alerts."""
    events = events_service.get_all_events()
    result = anomaly_service.scan_and_store_alerts(events)
    record_audit_log(
        action="anomaly_scan_completed",
        resource_type="anomaly_alerts",
        resource_id="rule_engine",
        actor_email=current_user["email"],
        details={
            "scanned_events": result["scanned_events"],
            "created_alerts": result["created_alerts"],
            "skipped_duplicates": result["skipped_duplicates"],
        },
    )
    return result


@router.get("/{alert_id}")
def get_anomaly(alert_id: str):
    alert = anomaly_service.get_alert(alert_id)
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Anomaly alert '{alert_id}' not found.",
        )
    return alert


@router.patch("/{alert_id}/status")
def update_anomaly_status(
    alert_id: str,
    payload: UpdateAlertStatusRequest,
    current_user: dict = Depends(get_current_user),
):
    updated = anomaly_service.update_alert_status(
        alert_id=alert_id,
        new_status=payload.status,
        reviewer_email=current_user["email"],
        reviewer_note=payload.reviewer_note,
    )
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Anomaly alert '{alert_id}' not found.",
        )
    record_audit_log(
        action=f"anomaly_{payload.status}",
        resource_type="anomaly_alert",
        resource_id=alert_id,
        actor_email=current_user["email"],
        details={"reviewer_note": payload.reviewer_note},
    )
    return updated
