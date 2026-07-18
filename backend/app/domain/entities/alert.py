from dataclasses import dataclass
from datetime import datetime
from typing import Optional

@dataclass
class ActiveAlert:
    name: str
    status: str            # firing
    severity: str          # Critical, High, Warning
    service: str           # Target service node
    summary: str
    description: str
    created_at: datetime

@dataclass
class AlertHistory:
    name: str
    status: str            # firing, resolved
    severity: str          # Critical, High, Warning
    service: str           # Target service node
    summary: str
    description: str
    created_at: datetime
    resolved_at: Optional[datetime] = None
    id: Optional[int] = None
