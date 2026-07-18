from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.domain.repositories.incident_repo import IncidentRepository
from app.domain.repositories.user_repo import UserRepository
from app.interface.api.dependencies import get_user_repository
from app.interface.schemas.incident_schemas import (
    IncidentCreateSchema,
    IncidentResponseSchema,
    IncidentUpdateSchema,
    IncidentTimelineResponseSchema,
    WebhookAlertSchema
)
from app.use_cases.incidents.incidents_use_cases import (
    ListIncidentsUseCase,
    CreateIncidentUseCase,
    UpdateIncidentUseCase,
    AutoTriggerIncidentUseCase
)

router = APIRouter()

# Dependency resolving the concrete SQLAlchemyIncidentRepository
def get_incident_repository(db: Session = Depends(get_db)) -> IncidentRepository:
    from app.infrastructure.db.repositories.incident_repo_impl import SQLAlchemyIncidentRepository
    return SQLAlchemyIncidentRepository(db)

@router.get("/", response_model=List[IncidentResponseSchema])
def list_incidents(
    status: Optional[str] = None,
    severity: Optional[str] = None,
    q: Optional[str] = None,
    repo: IncidentRepository = Depends(get_incident_repository)
):
    """Retrieve all incidents with optional search parameters and status/severity filters."""
    use_case = ListIncidentsUseCase(repo)
    return use_case.execute(status=status, severity=severity, search_query=q)

@router.post("/", response_model=IncidentResponseSchema, status_code=status.HTTP_201_CREATED)
def create_incident(
    payload: IncidentCreateSchema,
    repo: IncidentRepository = Depends(get_incident_repository)
):
    """Manually raise a new incident inside the platform."""
    use_case = CreateIncidentUseCase(repo)
    return use_case.execute(
        title=payload.title,
        description=payload.description,
        severity=payload.severity
    )

@router.get("/{incident_id}", response_model=IncidentResponseSchema)
def get_incident(
    incident_id: int,
    repo: IncidentRepository = Depends(get_incident_repository)
):
    """Retrieve details for a single incident."""
    incident = repo.get_by_id(incident_id)
    if not incident:
        raise HTTPException(status_code=404, detail=f"Incident with ID {incident_id} not found")
    return incident

@router.patch("/{incident_id}", response_model=IncidentResponseSchema)
def update_incident(
    incident_id: int,
    payload: IncidentUpdateSchema,
    repo: IncidentRepository = Depends(get_incident_repository),
    user_repo: UserRepository = Depends(get_user_repository)
):
    """Update fields on an existing incident and automatically append timeline audit logs."""
    use_case = UpdateIncidentUseCase(repo, user_repo)
    try:
        return use_case.execute(
            incident_id=incident_id,
            status=payload.status,
            severity=payload.severity,
            assigned_to_id=payload.assigned_to_id,
            resolution_notes=payload.resolution_notes,
            root_cause=payload.root_cause
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/{incident_id}/timeline", response_model=List[IncidentTimelineResponseSchema])
def get_incident_timeline(
    incident_id: int,
    repo: IncidentRepository = Depends(get_incident_repository)
):
    """Retrieve chronological audit timeline events for an incident."""
    incident = repo.get_by_id(incident_id)
    if not incident:
        raise HTTPException(status_code=404, detail=f"Incident with ID {incident_id} not found")
    return repo.get_timeline(incident_id)

@router.post("/webhook/alert", response_model=IncidentResponseSchema, status_code=status.HTTP_201_CREATED)
def simulate_webhook_alert(
    payload: WebhookAlertSchema,
    repo: IncidentRepository = Depends(get_incident_repository)
):
    """Mock alert webhook endpoint (Prometheus/Alertmanager) that automatically triggers an incident."""
    use_case = AutoTriggerIncidentUseCase(repo)
    return use_case.execute(
        alert_name=payload.alert_name,
        service=payload.service,
        details=payload.details,
        severity=payload.severity
    )
