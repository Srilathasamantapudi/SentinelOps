from typing import List, Optional
from sqlalchemy import or_
from sqlalchemy.orm import Session
from datetime import datetime

from app.domain.entities.incident import Incident, IncidentTimeline
from app.domain.repositories.incident_repo import IncidentRepository
from app.infrastructure.db.models.incident_model import IncidentModel, IncidentTimelineModel

class SQLAlchemyIncidentRepository(IncidentRepository):
    """SQLAlchemy database implementation of the IncidentRepository interface."""

    def __init__(self, db: Session):
        self.db = db

    def _to_domain(self, model: IncidentModel) -> Incident:
        return Incident(
            id=model.id,
            title=model.title,
            description=model.description,
            severity=model.severity,
            status=model.status,
            assigned_to_id=model.assigned_to_id,
            created_at=model.created_at,
            resolved_at=model.resolved_at,
            resolution_notes=model.resolution_notes,
            root_cause=model.root_cause
        )

    def _timeline_to_domain(self, model: IncidentTimelineModel) -> IncidentTimeline:
        return IncidentTimeline(
            id=model.id,
            incident_id=model.incident_id,
            description=model.description,
            created_at=model.created_at
        )

    def get_by_id(self, incident_id: int) -> Optional[Incident]:
        model = self.db.query(IncidentModel).filter(IncidentModel.id == incident_id).first()
        return self._to_domain(model) if model else None

    def get_all(
        self,
        status: Optional[str] = None,
        severity: Optional[str] = None,
        search_query: Optional[str] = None
    ) -> List[Incident]:
        query = self.db.query(IncidentModel)
        
        if status:
            query = query.filter(IncidentModel.status == status)
        if severity:
            query = query.filter(IncidentModel.severity == severity)
        if search_query:
            query = query.filter(
                or_(
                    IncidentModel.title.ilike(f"%{search_query}%"),
                    IncidentModel.description.ilike(f"%{search_query}%")
                )
            )
            
        # Return newest incidents first
        models = query.order_by(IncidentModel.created_at.desc()).all()
        return [self._to_domain(m) for m in models]

    def create(self, incident: Incident) -> Incident:
        model = IncidentModel(
            title=incident.title,
            description=incident.description,
            severity=incident.severity,
            status=incident.status,
            assigned_to_id=incident.assigned_to_id,
            resolution_notes=incident.resolution_notes,
            root_cause=incident.root_cause
        )
        self.db.add(model)
        self.db.commit()
        self.db.refresh(model)
        return self._to_domain(model)

    def update(self, incident: Incident) -> Incident:
        model = self.db.query(IncidentModel).filter(IncidentModel.id == incident.id).first()
        if model:
            model.title = incident.title
            model.description = incident.description
            model.severity = incident.severity
            model.status = incident.status
            model.assigned_to_id = incident.assigned_to_id
            model.resolved_at = incident.resolved_at
            model.resolution_notes = incident.resolution_notes
            model.root_cause = incident.root_cause
            self.db.commit()
            self.db.refresh(model)
            return self._to_domain(model)
        raise Exception(f"Incident with ID {incident.id} not found")

    def create_timeline_event(self, event: IncidentTimeline) -> IncidentTimeline:
        model = IncidentTimelineModel(
            incident_id=event.incident_id,
            description=event.description
        )
        self.db.add(model)
        self.db.commit()
        self.db.refresh(model)
        return self._timeline_to_domain(model)

    def get_timeline(self, incident_id: int) -> List[IncidentTimeline]:
        # Return in ascending chronological order for timeline feeds
        models = self.db.query(IncidentTimelineModel)\
            .filter(IncidentTimelineModel.incident_id == incident_id)\
            .order_by(IncidentTimelineModel.created_at.asc())\
            .all()
        return [self._timeline_to_domain(m) for m in models]
