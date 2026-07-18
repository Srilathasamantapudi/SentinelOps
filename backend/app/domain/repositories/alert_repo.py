from abc import ABC, abstractmethod
from typing import List, Optional
from app.domain.entities.alert import AlertHistory

class AlertRepository(ABC):
    
    @abstractmethod
    def get_all(
        self,
        status: Optional[str] = None,
        severity: Optional[str] = None,
        search_query: Optional[str] = None
    ) -> List[AlertHistory]:
        """Query alert histories by status, severity, and search matching filters."""
        pass

    @abstractmethod
    def save(self, alert: AlertHistory) -> AlertHistory:
        """Persist or update an AlertHistory record."""
        pass

    @abstractmethod
    def get_active_by_name_and_service(self, name: str, service: str) -> Optional[AlertHistory]:
        """Find the currently active (firing) historical alert match, if one exists."""
        pass
