from datetime import datetime
from typing import List, Optional
from app.domain.entities.incident import Incident, IncidentTimeline
from app.domain.repositories.incident_repo import IncidentRepository
from app.domain.repositories.user_repo import UserRepository

class ListIncidentsUseCase:
    """Orchestrates query lists for incidents supporting filters and search matching."""
    def __init__(self, repo: IncidentRepository):
        self.repo = repo

    def execute(
        self,
        status: Optional[str] = None,
        severity: Optional[str] = None,
        search_query: Optional[str] = None
    ) -> List[Incident]:
        return self.repo.get_all(status, severity, search_query)


class CreateIncidentUseCase:
    """Manually creates a new incident and logs initial timeline logs."""
    def __init__(self, repo: IncidentRepository):
        self.repo = repo

    def execute(self, title: str, description: str, severity: str, status: str = "Open") -> Incident:
        new_incident = Incident(
            title=title,
            description=description,
            severity=severity,
            status=status
        )
        created = self.repo.create(new_incident)
        
        # Log opening timeline track
        timeline_event = IncidentTimeline(
            incident_id=created.id,
            description="Incident manually reported by Operator.",
            created_at=datetime.utcnow()
        )
        self.repo.create_timeline_event(timeline_event)
        return created


class UpdateIncidentUseCase:
    """Updates fields on incidents, automatically logs audit changes onto the timeline."""
    def __init__(self, repo: IncidentRepository, user_repo: UserRepository):
        self.repo = repo
        self.user_repo = user_repo

    def execute(
        self,
        incident_id: int,
        status: Optional[str] = None,
        severity: Optional[str] = None,
        assigned_to_id: Optional[int] = None,
        resolution_notes: Optional[str] = None,
        root_cause: Optional[str] = None
    ) -> Incident:
        incident = self.repo.get_by_id(incident_id)
        if not incident:
            raise Exception(f"Incident {incident_id} not found")

        changes = []
        if status and status != incident.status:
            changes.append(f"Status changed from '{incident.status}' to '{status}'")
            incident.status = status
            if status in ["Resolved", "Closed"]:
                incident.resolved_at = datetime.utcnow()
            else:
                incident.resolved_at = None

        if severity and severity != incident.severity:
            changes.append(f"Severity changed from '{incident.severity}' to '{severity}'")
            incident.severity = severity

        if assigned_to_id is not None and assigned_to_id != incident.assigned_to_id:
            if assigned_to_id == 0:  # Code meaning unassigned
                changes.append("Incident unassigned")
                incident.assigned_to_id = None
            else:
                user = self.user_repo.get_by_id(assigned_to_id)
                user_name = user.full_name if user else f"User ID {assigned_to_id}"
                changes.append(f"Incident assigned to engineer: {user_name}")
                incident.assigned_to_id = assigned_to_id

        if resolution_notes is not None and resolution_notes != incident.resolution_notes:
            changes.append("Incident resolution notes updated.")
            incident.resolution_notes = resolution_notes

        if root_cause is not None and root_cause != incident.root_cause:
            changes.append("Incident root cause documented.")
            incident.root_cause = root_cause

        # Update model in DB
        updated = self.repo.update(incident)

        # Log timeline events in DB
        for change in changes:
            event = IncidentTimeline(
                incident_id=incident_id,
                description=change,
                created_at=datetime.utcnow()
            )
            self.repo.create_timeline_event(event)

        return updated


class AutoTriggerIncidentUseCase:
    """Simulates automatic alert-command webhooks triggering programmatic incidents."""
    def __init__(self, repo: IncidentRepository):
        self.repo = repo

    def execute(self, alert_name: str, service: str, details: str, severity: str = "Critical") -> Incident:
        title = f"Alert: {alert_name} triggered on core service '{service}'"
        description = f"Prometheus telemetry alert triggered automatically. Trace details: {details}"
        
        new_incident = Incident(
            title=title,
            description=description,
            severity=severity,
            status="Open"
        )
        created = self.repo.create(new_incident)
        
        # Log opening timeline track
        timeline_event = IncidentTimeline(
            incident_id=created.id,
            description="[Auto-Trigger] Prometheus Alertmanager webhook triggered incident automatically. Status set to Open.",
            created_at=datetime.utcnow()
        )
        self.repo.create_timeline_event(timeline_event)
        
        return created
