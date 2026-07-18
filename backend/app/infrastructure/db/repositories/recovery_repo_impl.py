from typing import List
from sqlalchemy.orm import Session
from datetime import datetime

from app.domain.entities.recovery import RecoveryLog
from app.domain.repositories.recovery_repo import RecoveryRepository
from app.infrastructure.db.models.recovery_model import RecoveryLogModel

class SQLAlchemyRecoveryRepository(RecoveryRepository):
    """SQLAlchemy implementation of the RecoveryRepository contract."""

    def __init__(self, db: Session):
        self.db = db

    def _to_domain(self, model: RecoveryLogModel) -> RecoveryLog:
        return RecoveryLog(
            id=model.id,
            service_name=model.service_name,
            target_type=model.target_type,
            action=model.action,
            status=model.status,
            log_message=model.log_message,
            created_at=model.created_at
        )

    def get_all(self, limit: int = 50) -> List[RecoveryLog]:
        # Return newest recovery logs first
        models = self.db.query(RecoveryLogModel)\
            .order_by(RecoveryLogModel.created_at.desc())\
            .limit(limit)\
            .all()
        return [self._to_domain(m) for m in models]

    def save(self, log: RecoveryLog) -> RecoveryLog:
        if log.id:
            model = self.db.query(RecoveryLogModel).filter(RecoveryLogModel.id == log.id).first()
            if model:
                model.status = log.status
                model.log_message = log.log_message
                self.db.commit()
                self.db.refresh(model)
                return self._to_domain(model)

        # Create new log entry
        model = RecoveryLogModel(
            service_name=log.service_name,
            target_type=log.target_type,
            action=log.action,
            status=log.status,
            log_message=log.log_message,
            created_at=log.created_at or datetime.utcnow()
        )
        self.db.add(model)
        self.db.commit()
        self.db.refresh(model)
        return self._to_domain(model)
