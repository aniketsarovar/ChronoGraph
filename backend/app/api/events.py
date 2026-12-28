"""Forensic event CRUD, filtering, and synthetic seed REST API endpoints."""

import sqlite3
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.security import get_current_user, record_audit_log
from app.graph.adapter import build_temporal_graph
from app.schemas.events import (
    EventCreate,
    EventListResponse,
    EventOut,
    EventUpdate,
    SeedResponse,
)
from app.services import events_service

router = APIRouter(prefix="/events", tags=["Events"])


@router.get("", response_model=EventListResponse)
def list_events(
    search: Optional[str] = Query(default=None, max_length=120),
    actor: Optional[str] = Query(default=None, max_length=128),
    event_type: Optional[str] = Query(default=None, max_length=64),
    severity: Optional[str] = Query(default=None, max_length=32),
    from_ts: Optional[str] = Query(default=None, max_length=64),
    to_ts: Optional[str] = Query(default=None, max_length=64),
    order: str = Query(default="asc", pattern=r"^(asc|desc)$"),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
):
    items, total = events_service.list_events(
        search=search,
        actor=actor,
        event_type=event_type,
        severity=severity,
        from_ts=from_ts,
        to_ts=to_ts,
        order=order,
        limit=limit,
        offset=offset,
    )
    return EventListResponse(items=items, total=total, limit=limit, offset=offset)


@router.post("/seed", response_model=SeedResponse)
def seed_synthetic_events(current_user: dict = Depends(get_current_user)):
    """Idempotently load sample_data/sample_events.json into SQLite."""
    try:
        result = events_service.seed_sample_events()
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    record_audit_log(
        action="events_seeded",
        resource_type="events",
        resource_id="sample_events.json",
        actor_email=current_user["email"],
        details={
            "inserted": result["inserted"],
            "skipped_duplicates": result["skipped_duplicates"],
        },
    )
    return SeedResponse(**result)


@router.get("/graph")
def get_events_graph(
    search: Optional[str] = Query(default=None, max_length=120),
    actor: Optional[str] = Query(default=None, max_length=128),
    event_type: Optional[str] = Query(default=None, max_length=64),
    severity: Optional[str] = Query(default=None, max_length=32),
    from_ts: Optional[str] = Query(default=None, max_length=64),
    to_ts: Optional[str] = Query(default=None, max_length=64),
    limit: int = Query(default=200, ge=1, le=500),
):
    """Return temporal graph nodes and edges derived from filtered SQLite events."""
    items, total = events_service.list_events(
        search=search,
        actor=actor,
        event_type=event_type,
        severity=severity,
        from_ts=from_ts,
        to_ts=to_ts,
        order="asc",
        limit=limit,
        offset=0,
    )
    graph = build_temporal_graph(items)
    return {
        "total_events": total,
        "included_events": len(items),
        **graph,
    }


@router.get("/{event_id}", response_model=EventOut)
def get_event(event_id: str):
    event = events_service.get_event_by_id(event_id)
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )
    return EventOut(**event)


@router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    current_user: dict = Depends(get_current_user),
):
    try:
        created = events_service.create_event(payload)
    except sqlite3.IntegrityError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Event ID '{payload.event_id}' already exists.",
        ) from exc

    record_audit_log(
        action="event_created",
        resource_type="event",
        resource_id=created["id"],
        actor_email=current_user["email"],
        details={"event_type": created["event_type"], "severity": created["severity"]},
    )
    return EventOut(**created)


@router.put("/{event_id}", response_model=EventOut)
def update_event(
    event_id: str,
    payload: EventUpdate,
    current_user: dict = Depends(get_current_user),
):
    updated = events_service.update_event(event_id, payload)
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )

    record_audit_log(
        action="event_updated",
        resource_type="event",
        resource_id=event_id,
        actor_email=current_user["email"],
    )
    return EventOut(**updated)


@router.delete("/{event_id}")
def delete_event(
    event_id: str,
    current_user: dict = Depends(get_current_user),
):
    deleted = events_service.delete_event(event_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )

    record_audit_log(
        action="event_deleted",
        resource_type="event",
        resource_id=event_id,
        actor_email=current_user["email"],
    )
    return {"deleted": True, "event_id": event_id}
