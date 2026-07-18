from dataclasses import dataclass
from datetime import datetime
from typing import Optional

@dataclass
class IncidentTimeline:
    incident_id: int
    description: str
    created_at: datetime
    id: Optional[int] = None

@dataclass
class Incident:
    title: str
    description: str
    severity: str          # Critical, High, Medium, Low
    status: str            # Open, Investigating, Resolved, Closed
    assigned_to_id: Optional[int] = None
    created_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    resolution_notes: Optional[str] = None
    root_cause: Optional[str] = None
    id: Optional[int] = None
