from abc import ABC, abstractmethod
from typing import List
from app.domain.entities.recovery import RecoveryLog

class RecoveryRepository(ABC):
    
    @abstractmethod
    def get_all(self, limit: int = 50) -> List[RecoveryLog]:
        """Retrieve chronological history of automated SRE recovery logs."""
        pass

    @abstractmethod
    def save(self, log: RecoveryLog) -> RecoveryLog:
        """Persist or update an automated recovery event log."""
        pass
