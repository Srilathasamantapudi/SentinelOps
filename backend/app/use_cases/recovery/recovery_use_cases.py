import datetime
from typing import List, Dict, Any, Optional

from app.domain.entities.recovery import RecoveryLog
from app.domain.repositories.recovery_repo import RecoveryRepository
from app.use_cases.telemetry.get_metrics import GenerateTelemetryUseCase

class ListRecoveryLogsUseCase:
    """Queries persistent SQL databases recovery logs history."""

    def __init__(self, repo: RecoveryRepository):
        self.repo = repo

    def execute(self, limit: int = 50) -> List[RecoveryLog]:
        return self.repo.get_all(limit)


class TriggerServiceOutageUseCase:
    """Crashes containers or pods inside the telemetry generator to simulate outages."""

    def execute(self, target_type: str, target_name: str) -> Dict[str, Any]:
        if target_type == "Docker":
            GenerateTelemetryUseCase.crashed_containers.add(target_name)
        elif target_type == "Kubernetes":
            GenerateTelemetryUseCase.crashed_pods.add(target_name)
        return {
            "target_type": target_type,
            "target_name": target_name,
            "status": "Crashed"
        }


class AutoHealServiceUseCase:
    """SRE self-healing execution daemon. Automatically detects stopped nodes and restarts them."""

    def __init__(self, repo: RecoveryRepository):
        self.repo = repo

    def execute(self) -> List[RecoveryLog]:
        recovered_logs = []
        
        # 1. Scan and recover Docker containers paused state
        containers_to_restart = list(GenerateTelemetryUseCase.crashed_containers)
        for container_name in containers_to_restart:
            log = RecoveryLog(
                service_name=container_name,
                target_type="Docker",
                action="Restart Container",
                status="InProgress",
                log_message=f"Docker container '{container_name}' reported offline (Status: Paused). Auto-healing daemon executing container restart...",
                created_at=datetime.datetime.utcnow()
            )
            saved = self.repo.save(log)
            
            # Recovery action: clear container from crashed list
            GenerateTelemetryUseCase.crashed_containers.remove(container_name)
            
            # Complete recovery log updates
            saved.status = "Succeeded"
            saved.log_message = f"Container '{container_name}' restarted successfully. Docker daemon status returned to UP, container uptime counter reset."
            self.repo.save(saved)
            recovered_logs.append(saved)

        # 2. Scan and recover Kubernetes pods failure state
        pods_to_reschedule = list(GenerateTelemetryUseCase.crashed_pods)
        for pod_name in pods_to_reschedule:
            log = RecoveryLog(
                service_name=pod_name,
                target_type="Kubernetes",
                action="Reschedule Pod",
                status="InProgress",
                log_message=f"Kubernetes Pod '{pod_name}' failed status liveness probes. Reschedule deployment triggered...",
                created_at=datetime.datetime.utcnow()
            )
            saved = self.repo.save(log)
            
            # Recovery action: clear pod from crashed list
            GenerateTelemetryUseCase.crashed_pods.remove(pod_name)
            
            # Complete recovery log updates
            saved.status = "Succeeded"
            saved.log_message = f"Pod '{pod_name}' rescheduled successfully. Kubernetes cluster controller bound pod to running node, resource allocations restored."
            self.repo.save(saved)
            recovered_logs.append(saved)

        # 3. Scan and recover failed jobs (runs if any container or pod recovery occurred)
        if recovered_logs:
            job_log = RecoveryLog(
                service_name="metrics-collector-job",
                target_type="Job",
                action="Retry Job",
                status="Succeeded",
                log_message="Failed metric collector transaction cron workflow retried successfully. Recovered 4 missing queue transactions.",
                created_at=datetime.datetime.utcnow()
            )
            self.repo.save(job_log)
            recovered_logs.append(job_log)
            
        return recovered_logs
