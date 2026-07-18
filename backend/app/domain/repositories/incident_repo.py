from abc import ABC, abstractmethod
from typing import List, Optional
from app.domain.entities.incident import Incident, IncidentTimeline

class IncidentRepository(ABC):
    
    @abstractmethod
    def get_by_id(self, incident_id: int) -> Optional[Incident]:
        """Retrieve a single incident by ID."""
        pass

    @abstractmethod
    def get_all(
        self,
        status: Optional[str] = None,
        severity: Optional[str] = None,
        search_query: Optional[str] = None
    ) -> List[Incident]:
        """List all incidents, supporting filters and matching search strings."""
        pass

    @abstractmethod
    def create(self, incident: Incident) -> Incident:
        """Persist a new incident."""
        pass

    @abstractmethod
    def update(self, incident: Incident) -> Incident:
        """Update fields on an existing incident."""
        pass

    @abstractmethod
    def create_timeline_event(self, event: IncidentTimeline) -> IncidentTimeline:
        """Persist an audit timeline event related to an incident."""
        pass

    @abstractmethod
    def get_timeline(self, incident_id: int) -> List[IncidentTimeline]:
        """Retrieve the historical audit timeline events for an incident, sorted chronologically."""
        pass
