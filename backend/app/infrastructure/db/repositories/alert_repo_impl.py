from typing import List, Optional
from sqlalchemy import or_
from sqlalchemy.orm import Session
from datetime import datetime

from app.domain.entities.alert import AlertHistory
from app.domain.repositories.alert_repo import AlertRepository
from app.infrastructure.db.models.alert_model import AlertHistoryModel

class SQLAlchemyAlertRepository(AlertRepository):
    """SQLAlchemy implementation of the AlertRepository contract."""

    def __init__(self, db: Session):
        self.db = db

    def _to_domain(self, model: AlertHistoryModel) -> AlertHistory:
        return AlertHistory(
            id=model.id,
            name=model.name,
            status=model.status,
            severity=model.severity,
            service=model.service,
            summary=model.summary,
            description=model.description,
            created_at=model.created_at,
            resolved_at=model.resolved_at
        )

    def get_all(
        self,
        status: Optional[str] = None,
        severity: Optional[str] = None,
        search_query: Optional[str] = None
    ) -> List[AlertHistory]:
        query = self.db.query(AlertHistoryModel)
        
        if status:
            query = query.filter(AlertHistoryModel.status == status)
        if severity:
            query = query.filter(AlertHistoryModel.severity == severity)
        if search_query:
            query = query.filter(
                or_(
                    AlertHistoryModel.name.ilike(f"%{search_query}%"),
                    AlertHistoryModel.summary.ilike(f"%{search_query}%"),
                    AlertHistoryModel.description.ilike(f"%{search_query}%")
                )
            )
            
        # Return newest logs first
        models = query.order_by(AlertHistoryModel.created_at.desc()).all()
        return [self._to_domain(m) for m in models]

    def save(self, alert: AlertHistory) -> AlertHistory:
        if alert.id:
            model = self.db.query(AlertHistoryModel).filter(AlertHistoryModel.id == alert.id).first()
            if model:
                model.status = alert.status
                model.resolved_at = alert.resolved_at
                self.db.commit()
                self.db.refresh(model)
                return self._to_domain(model)

        # Create new entry
        model = AlertHistoryModel(
            name=alert.name,
            status=alert.status,
            severity=alert.severity,
            service=alert.service,
            summary=alert.summary,
            description=alert.description,
            created_at=alert.created_at or datetime.utcnow(),
            resolved_at=alert.resolved_at
        )
        self.db.add(model)
        self.db.commit()
        self.db.refresh(model)
        return self._to_domain(model)

    def get_active_by_name_and_service(self, name: str, service: str) -> Optional[AlertHistory]:
        model = self.db.query(AlertHistoryModel)\
            .filter(
                AlertHistoryModel.name == name,
                AlertHistoryModel.service == service,
                AlertHistoryModel.status == "firing"
            )\
            .first()
        return self._to_domain(model) if model else None
