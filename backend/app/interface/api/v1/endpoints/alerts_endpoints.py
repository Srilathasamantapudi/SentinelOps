from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.domain.repositories.alert_repo import AlertRepository
from app.domain.repositories.incident_repo import IncidentRepository

router = APIRouter()

def get_alert_repository(db: Session = Depends(get_db)) -> AlertRepository:
    from app.infrastructure.db.repositories.alert_repo_impl import SQLAlchemyAlertRepository
    return SQLAlchemyAlertRepository(db)

def get_incident_repository(db: Session = Depends(get_db)) -> IncidentRepository:
    from app.infrastructure.db.repositories.incident_repo_impl import SQLAlchemyIncidentRepository
    return SQLAlchemyIncidentRepository(db)

@router.get("/active")
def get_active_alerts():
    """Query currently firing alerts calculated by Prometheus alarm engines."""
    from app.use_cases.alerts.alerts_use_cases import ListActiveAlertsUseCase
    use_case = ListActiveAlertsUseCase()
    return use_case.execute()

@router.get("/history")
def get_alert_history(
    status: Optional[str] = None,
    severity: Optional[str] = None,
    q: Optional[str] = None,
    repo: AlertRepository = Depends(get_alert_repository)
):
    """Retrieve persistent historical alerts logged by Alertmanager pushes."""
    from app.use_cases.alerts.alerts_use_cases import ListAlertHistoryUseCase
    use_case = ListAlertHistoryUseCase(repo)
    return use_case.execute(status=status, severity=severity, search_query=q)

@router.post("/webhook", status_code=status.HTTP_200_OK)
def alertmanager_webhook(
    payload: dict,
    alert_repo: AlertRepository = Depends(get_alert_repository),
    incident_repo: IncidentRepository = Depends(get_incident_repository)
):
    """REST endpoint called by Prometheus Alertmanager to report changes in alerts states."""
    from app.use_cases.alerts.alerts_use_cases import AlertWebhookIngestUseCase
    use_case = AlertWebhookIngestUseCase(alert_repo, incident_repo)
    try:
        return use_case.execute(payload)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
