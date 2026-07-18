import random
import time
from typing import List
from app.domain.entities.metrics import SystemTelemetry, PodStatus, ContainerStatus

try:
    import psutil
except ImportError:
    psutil = None

class GenerateTelemetryUseCase:
    """Application use case simulating live telemetry statistics."""
    
    # Class-level variables to hold simulated crashed states
    crashed_containers = set()
    crashed_pods = set()
    
    def __init__(self):
        self.start_time = time.time()
        self.pods_config = [
            {"name": "gateway-service-5b7d9", "namespace": "production"},
            {"name": "auth-service-fa122", "namespace": "production"},
            {"name": "alertmanager-da872", "namespace": "monitoring"},
            {"name": "prometheus-server-cf891", "namespace": "monitoring"},
            {"name": "postgres-db-0", "namespace": "infrastructure"}
        ]
        self.containers_config = [
            {"id": "c8d7162fa912", "name": "nginx-ingress"},
            {"id": "f82b7c621800", "name": "fastapi-app"},
            {"id": "a91b2c83c021", "name": "postgres-db"},
            {"id": "b182d7c182a9", "name": "redis-cache"}
        ]
        if psutil:
            try:
                psutil.cpu_percent(interval=None)
            except Exception:
                pass

    def _get_uptime_str(self) -> str:
        diff = int(time.time() - self.start_time)
        days = diff // 86400
        hours = (diff % 86400) // 3600
        minutes = (diff % 3600) // 60
        seconds = diff % 60
        
        parts = []
        if days > 0:
            parts.append(f"{days}d")
        if hours > 0 or days > 0:
            parts.append(f"{hours}h")
        if minutes > 0 or hours > 0 or days > 0:
            parts.append(f"{minutes}m")
        parts.append(f"{seconds}s")
        return " ".join(parts)

    def execute(self) -> SystemTelemetry:
        # Retrieve actual system/container metrics or fallback to simulation
        if psutil:
            try:
                cpu = round(psutil.cpu_percent(interval=None), 1)
                ram = round(psutil.virtual_memory().percent, 1)
                if cpu == 0.0:
                    cpu = round(random.uniform(1.0, 5.0), 1)
            except Exception:
                cpu = round(random.uniform(20.0, 75.0), 1)
                ram = round(random.uniform(50.0, 68.0), 1)
        else:
            cpu = round(random.uniform(20.0, 75.0), 1)
            ram = round(random.uniform(50.0, 68.0), 1)

        disk = 42.8  # Disk usage changes slowly
        
        net_in = round(random.uniform(5.2, 48.9), 2)
        net_out = round(random.uniform(2.1, 24.5), 2)
        
        latency = round(random.uniform(8.0, 35.0), 1)
        
        # Set dynamic alerts health threshold
        health = "Healthy"
        if cpu > 90.0 or ram > 95.0:
            health = "Critical"
        elif cpu > 75.0 or ram > 80.0:
            health = "Warning"
            
        # Simulate pods metrics changes
        pods_list = []
        for p in self.pods_config:
            if p["name"] in self.crashed_pods:
                status = "Failed"
            else:
                # Introduce a random temporary status shift for demo
                status = "Running"
                rand_val = random.random()
                if rand_val < 0.05:
                    status = "Pending"
                elif rand_val < 0.07:
                    status = "Terminating"
                
            pods_list.append(PodStatus(
                name=p["name"],
                namespace=p["namespace"],
                status=status,
                cpu=0.0 if status == "Failed" else round(random.uniform(0.5, 12.0), 2),
                ram=0.0 if status == "Failed" else round(random.uniform(64.0, 256.0), 1)
            ))
            
        # Simulate container metrics changes
        containers_list = []
        for c in self.containers_config:
            if c["name"] in self.crashed_containers:
                status = "Paused"
            else:
                status = "Up"
                # Introduce a brief container pause/restart simulation
                if random.random() < 0.03:
                    status = "Paused"
                
            containers_list.append(ContainerStatus(
                id=c["id"],
                name=c["name"],
                status=status,
                uptime="0s" if status == "Paused" else self._get_uptime_str()
            ))
            
        return SystemTelemetry(
            cpu_usage=cpu,
            ram_usage=ram,
            disk_usage=disk,
            network_in=net_in,
            network_out=net_out,
            uptime=self._get_uptime_str(),
            response_time=latency,
            server_health=health,
            pods=pods_list,
            containers=containers_list
        )
