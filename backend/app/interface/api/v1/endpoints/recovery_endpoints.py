from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel

from app.core.database import get_db
from app.domain.repositories.recovery_repo import RecoveryRepository

router = APIRouter()

def get_recovery_repository(db: Session = Depends(get_db)) -> RecoveryRepository:
    from app.infrastructure.db.repositories.recovery_repo_impl import SQLAlchemyRecoveryRepository
    return SQLAlchemyRecoveryRepository(db)

class OutageRequestSchema(BaseModel):
    target_type: str        # Docker, Kubernetes
    target_name: str

@router.get("/logs")
def get_recovery_logs(
    limit: int = 50,
    repo: RecoveryRepository = Depends(get_recovery_repository)
):
    """Retrieve historical logs of automated SRE recovery actions."""
    from app.use_cases.recovery.recovery_use_cases import ListRecoveryLogsUseCase
    use_case = ListRecoveryLogsUseCase(repo)
    return use_case.execute(limit)

@router.post("/trigger-outage")
def trigger_outage(
    payload: OutageRequestSchema,
):
    """Simulate node outages by injecting paused or failed states in telemetry."""
    from app.use_cases.recovery.recovery_use_cases import TriggerServiceOutageUseCase
    use_case = TriggerServiceOutageUseCase()
    return use_case.execute(payload.target_type, payload.target_name)

@router.post("/heal-check")
def execute_heal_check(
    repo: RecoveryRepository = Depends(get_recovery_repository)
):
    """Manually execute SRE auto-healing rule evaluations to restart failed nodes."""
    from app.use_cases.recovery.recovery_use_cases import AutoHealServiceUseCase
    use_case = AutoHealServiceUseCase(repo)
    return use_case.execute()
