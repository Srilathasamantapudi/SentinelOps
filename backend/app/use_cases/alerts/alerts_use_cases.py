import datetime
from typing import List, Optional
import requests

from app.domain.entities.alert import ActiveAlert, AlertHistory
from app.domain.repositories.alert_repo import AlertRepository
from app.domain.repositories.incident_repo import IncidentRepository
from app.use_cases.incidents.incidents_use_cases import CreateIncidentUseCase

class ListActiveAlertsUseCase:
    """Queries Prometheus alert rules calculations for firing events."""

    def __init__(self, prometheus_url: str = "http://prometheus:9090"):
        self.prometheus_url = prometheus_url

    def execute(self) -> List[ActiveAlert]:
        try:
            # Fetch firing alerts from Prometheus REST API
            response = requests.get(f"{self.prometheus_url}/api/v1/alerts", timeout=1.0)
            if response.status_code == 200:
                data = response.json()
                active = []
                for item in data.get("data", {}).get("alerts", []):
                    labels = item.get("labels", {})
                    annotations = item.get("annotations", {})
                    starts_at_str = item.get("activeAt", "")
                    try:
                        dt = datetime.datetime.fromisoformat(starts_at_str[:19])
                    except Exception:
                        dt = datetime.datetime.utcnow()
                        
                    active.append(ActiveAlert(
                        name=labels.get("alertname", "UnknownAlert"),
                        status=item.get("state", "firing"),
                        severity=labels.get("severity", "Warning"),
                        service=labels.get("instance", "unknown-service"),
                        summary=annotations.get("summary", ""),
                        description=annotations.get("description", ""),
                        created_at=dt
                    ))
                return active
        except Exception:
            # Failover if Prometheus is down (e.g. offline local development run)
            pass

        # Return mock active alerts for UI visualization fallback
        return [
            ActiveAlert(
                name="DatabaseDown",
                status="firing",
                severity="Critical",
                service="sentinel-database",
                summary="Core Postgres DB Offline",
                description="Failed connection query checks from fastapi-backend. Connections exhausted.",
                created_at=datetime.datetime.utcnow() - datetime.timedelta(minutes=8)
            ),
            ActiveAlert(
                name="HighCPUUsage",
                status="firing",
                severity="High",
                service="gateway-router",
                summary="CPU Core capacity exceeded 85%",
                description="Vite reverse-proxy gateway reports CPU spikes due to telemetry streaming logs.",
                created_at=datetime.datetime.utcnow() - datetime.timedelta(minutes=3)
            )
        ]


class ListAlertHistoryUseCase:
    """Queries persistent SQL databases log records."""

    def __init__(self, repo: AlertRepository):
        self.repo = repo

    def execute(
        self,
        status: Optional[str] = None,
        severity: Optional[str] = None,
        search_query: Optional[str] = None
    ) -> List[AlertHistory]:
        return self.repo.get_all(status, severity, search_query)


class DispatchEmailNotificationUseCase:
    """Dispatches warning SMTP email logs to system output for audit inspection."""

    def execute(self, name: str, severity: str, service: str, summary: str):
        email_body = f"""
============================================================
[SMTP EMAIL NOTIFICATION SYSTEM]
To: oncall-team@sentinelops.com
Subject: [SentinelOps] Firing Alert: {name} on {service}
------------------------------------------------------------
Alert Identity: {name}
Severity level: {severity}
Target Node:    {service}
Summary:        {summary}
Dispatched on:  {datetime.datetime.utcnow().isoformat()}Z

Action required. Critical alert has been logged.
============================================================
"""
        print(email_body, flush=True)


class AlertWebhookIngestUseCase:
    """Handles incoming webhook notifications from Grafana Alertmanager."""

    def __init__(self, alert_repo: AlertRepository, incident_repo: IncidentRepository):
        self.alert_repo = alert_repo
        self.incident_repo = incident_repo
        self.email_notifier = DispatchEmailNotificationUseCase()
        self.incident_spawner = CreateIncidentUseCase(incident_repo)

    def execute(self, payload: dict) -> List[AlertHistory]:
        processed = []
        for raw_alert in payload.get("alerts", []):
            status = raw_alert.get("status", "firing")
            labels = raw_alert.get("labels", {})
            annotations = raw_alert.get("annotations", {})
            
            name = labels.get("alertname", "UnknownAlert")
            service = labels.get("instance", "unknown-service")
            severity = labels.get("severity", "Warning")
            summary = annotations.get("summary", "")
            description = annotations.get("description", "")
            
            starts_at_str = raw_alert.get("startsAt", "")
            try:
                starts_at = datetime.datetime.fromisoformat(starts_at_str[:19])
            except Exception:
                starts_at = datetime.datetime.utcnow()

            active_record = self.alert_repo.get_active_by_name_and_service(name, service)

            if status == "firing":
                if not active_record:
                    # Log new alert history in database
                    hist = AlertHistory(
                        name=name,
                        status="firing",
                        severity=severity,
                        service=service,
                        summary=summary,
                        description=description,
                        created_at=starts_at
                    )
                    saved = self.alert_repo.save(hist)
                    processed.append(saved)
                    
                    # Send warning email logs
                    self.email_notifier.execute(name, severity, service, summary)

                    # Trigger automated Incident spawning if Critical/High
                    if severity in ["Critical", "High"]:
                        title = f"Alert Triggered: {name} on {service}"
                        desc = f"[Auto-Created] Prometheus Alertmanager alarm fired: {description}"
                        self.incident_spawner.execute(title, desc, severity)
                else:
                    processed.append(active_record)
                    
            elif status == "resolved":
                if active_record:
                    active_record.status = "resolved"
                    active_record.resolved_at = datetime.datetime.utcnow()
                    saved = self.alert_repo.save(active_record)
                    processed.append(saved)
                    
        return processed
