"""Feature 1 — AI Incident Reconstruction REST API endpoints."""

from fastapi import APIRouter, HTTPException, status

from app.services import events_service, reconstruction_service

router = APIRouter(prefix="/reconstruction", tags=["Incident Reconstruction"])


@router.get("")
def list_reconstructed_incidents():
    events = events_service.get_all_events()
    return reconstruction_service.list_reconstructed_incidents(events)


@router.get("/{incident_id}")
def get_reconstructed_incident(incident_id: str):
    events = events_service.get_all_events()
    incident = reconstruction_service.get_reconstructed_incident(events, incident_id)
    if not incident:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Reconstructed incident '{incident_id}' not found.",
        )
    return incident
