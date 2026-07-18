from pydantic import BaseModel, ConfigDict, Field
from datetime import datetime
from typing import Optional, Literal

class IncidentTimelineResponseSchema(BaseModel):
    id: int
    incident_id: int
    description: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class IncidentBaseSchema(BaseModel):
    title: str = Field(..., max_length=255)
    description: str
    severity: Literal["Critical", "High", "Medium", "Low"]
    status: Literal["Open", "Investigating", "Resolved", "Closed"] = "Open"

class IncidentCreateSchema(BaseModel):
    title: str = Field(..., max_length=255, description="Brief summary of the incident")
    description: str = Field(..., description="Full descriptive logs of the incident indicators")
    severity: Literal["Critical", "High", "Medium", "Low"]

class IncidentUpdateSchema(BaseModel):
    status: Optional[Literal["Open", "Investigating", "Resolved", "Closed"]] = None
    severity: Optional[Literal["Critical", "High", "Medium", "Low"]] = None
    assigned_to_id: Optional[int] = None
    resolution_notes: Optional[str] = None
    root_cause: Optional[str] = None

class IncidentResponseSchema(IncidentBaseSchema):
    id: int
    assigned_to_id: Optional[int] = None
    created_at: datetime
    resolved_at: Optional[datetime] = None
    resolution_notes: Optional[str] = None
    root_cause: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class WebhookAlertSchema(BaseModel):
    alert_name: str = Field(..., alias="alertName")
    service: str
    details: str
    severity: Optional[Literal["Critical", "High", "Medium", "Low"]] = "Critical"

    model_config = ConfigDict(
        populate_by_name=True,
        extra="ignore"
    )
