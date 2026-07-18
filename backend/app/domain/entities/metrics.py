from dataclasses import dataclass
from typing import List

@dataclass
class PodStatus:
    name: str
    namespace: str
    status: str  # Running, Pending, Failed, Terminating
    cpu: float   # CPU share
    ram: float   # RAM usage in MB

@dataclass
class ContainerStatus:
    id: str
    name: str
    status: str  # Up, Paused, Exited
    uptime: str

@dataclass
class SystemTelemetry:
    cpu_usage: float
    ram_usage: float
    disk_usage: float
    network_in: float      # in MB/s
    network_out: float     # in MB/s
    uptime: str
    response_time: float   # in ms
    server_health: str     # Healthy, Warning, Critical
    pods: List[PodStatus]
    containers: List[ContainerStatus]
