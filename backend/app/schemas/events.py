"""Forensic event Pydantic schemas."""

from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field

SeverityLevel = Literal["low", "medium", "high", "critical"]


class EventBase(BaseModel):
    timestamp: str = Field(..., min_length=10, max_length=64, description="ISO-8601 UTC timestamp")
    event_type: str = Field(..., min_length=2, max_length=64)
    actor: str = Field(..., min_length=1, max_length=128)
    action: str = Field(..., min_length=1, max_length=128)
    target: str = Field(..., min_length=1, max_length=512)
    device: Optional[str] = Field(default=None, max_length=128)
    ip_address: Optional[str] = Field(default=None, max_length=64)
    application: Optional[str] = Field(default=None, max_length=128)
    severity: SeverityLevel = "low"
    metadata: Dict[str, Any] = Field(default_factory=dict)
    is_synthetic: bool = True


class EventCreate(EventBase):
    event_id: str = Field(..., min_length=2, max_length=64, pattern=r"^[A-Za-z0-9_-]+$")


class EventUpdate(BaseModel):
    timestamp: Optional[str] = Field(default=None, min_length=10, max_length=64)
    event_type: Optional[str] = Field(default=None, min_length=2, max_length=64)
    actor: Optional[str] = Field(default=None, min_length=1, max_length=128)
    action: Optional[str] = Field(default=None, min_length=1, max_length=128)
    target: Optional[str] = Field(default=None, min_length=1, max_length=512)
    device: Optional[str] = Field(default=None, max_length=128)
    ip_address: Optional[str] = Field(default=None, max_length=64)
    application: Optional[str] = Field(default=None, max_length=128)
    severity: Optional[SeverityLevel] = None
    metadata: Optional[Dict[str, Any]] = None
    is_synthetic: Optional[bool] = None


class EventOut(EventBase):
    id: str
    created_at: str


class EventListResponse(BaseModel):
    items: List[EventOut]
    total: int
    limit: int
    offset: int


class SeedResponse(BaseModel):
    inserted: int
    skipped_duplicates: int
    total_events: int
    source_file: str
    is_synthetic: bool = True
