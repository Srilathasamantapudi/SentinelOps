from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel

from app.core.database import get_db
from app.domain.repositories.anomaly_repo import AnomalyRepository
from app.domain.repositories.incident_repo import IncidentRepository

router = APIRouter()

def get_anomaly_repository(db: Session = Depends(get_db)) -> AnomalyRepository:
    from app.infrastructure.db.repositories.anomaly_repo_impl import SQLAlchemyAnomalyRepository
    return SQLAlchemyAnomalyRepository(db)

def get_incident_repository(db: Session = Depends(get_db)) -> IncidentRepository:
    from app.infrastructure.db.repositories.incident_repo_impl import SQLAlchemyIncidentRepository
    return SQLAlchemyIncidentRepository(db)

class EvaluateRequestSchema(BaseModel):
    force_metric: Optional[str] = None  # CPU, Memory, Network, ResponseTime

@router.get("/history")
def get_anomaly_history(
    limit: int = 50,
    repo: AnomalyRepository = Depends(get_anomaly_repository)
):
    """Retrieve historical logs of detected anomalies."""
    from app.use_cases.anomaly.anomaly_use_cases import ListAnomaliesUseCase
    use_case = ListAnomaliesUseCase(repo)
    return use_case.execute(limit)

@router.post("/evaluate")
def evaluate_anomalies(
    payload: Optional[EvaluateRequestSchema] = None,
    anomaly_repo: AnomalyRepository = Depends(get_anomaly_repository),
    incident_repo: IncidentRepository = Depends(get_incident_repository)
):
    """Run immediate Z-Score analysis over live telemetry metrics streams."""
    from app.use_cases.anomaly.anomaly_use_cases import EvaluateAnomaliesUseCase
    use_case = EvaluateAnomaliesUseCase(anomaly_repo, incident_repo)
    force = payload.force_metric if payload else None
    return use_case.execute(force)
