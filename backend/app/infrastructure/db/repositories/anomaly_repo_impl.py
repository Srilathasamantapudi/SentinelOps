from typing import List
from sqlalchemy.orm import Session
from datetime import datetime

from app.domain.entities.anomaly import Anomaly
from app.domain.repositories.anomaly_repo import AnomalyRepository
from app.infrastructure.db.models.anomaly_model import AnomalyModel

class SQLAlchemyAnomalyRepository(AnomalyRepository):
    """SQLAlchemy implementation of the AnomalyRepository contract."""

    def __init__(self, db: Session):
        self.db = db

    def _to_domain(self, model: AnomalyModel) -> Anomaly:
        return Anomaly(
            id=model.id,
            metric_type=model.metric_type,
            value=model.value,
            confidence_score=model.confidence_score,
            prediction=model.prediction,
            created_at=model.created_at
        )

    def get_all(self, limit: int = 50) -> List[Anomaly]:
        # Order by newest first
        models = self.db.query(AnomalyModel)\
            .order_by(AnomalyModel.created_at.desc())\
            .limit(limit)\
            .all()
        return [self._to_domain(m) for m in models]

    def save(self, anomaly: Anomaly) -> Anomaly:
        model = AnomalyModel(
            metric_type=anomaly.metric_type,
            value=anomaly.value,
            confidence_score=anomaly.confidence_score,
            prediction=anomaly.prediction,
            created_at=anomaly.created_at or datetime.utcnow()
        )
        self.db.add(model)
        self.db.commit()
        self.db.refresh(model)
        return self._to_domain(model)
