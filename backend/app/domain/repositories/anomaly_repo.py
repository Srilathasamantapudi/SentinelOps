from abc import ABC, abstractmethod
from typing import List
from app.domain.entities.anomaly import Anomaly

class AnomalyRepository(ABC):
    
    @abstractmethod
    def get_all(self, limit: int = 50) -> List[Anomaly]:
        """Retrieve chronological history of detected anomalies."""
        pass

    @abstractmethod
    def save(self, anomaly: Anomaly) -> Anomaly:
        """Persist a newly detected anomaly log."""
        pass
