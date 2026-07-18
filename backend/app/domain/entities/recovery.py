from dataclasses import dataclass
from datetime import datetime
from typing import Optional

@dataclass
class RecoveryLog:
    service_name: str
    target_type: str          # Docker, Kubernetes, Job
    action: str               # Restart Container, Reschedule Pod, Retry Job
    status: str               # InProgress, Succeeded, Failed
    log_message: str
    created_at: datetime
    id: Optional[int] = None
