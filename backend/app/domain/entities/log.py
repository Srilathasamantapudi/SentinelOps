from dataclasses import dataclass

@dataclass
class LogRecord:
    timestamp: str       # ISO timestamp
    level: str           # INFO, WARN, ERROR
    service: str         # Originating service name (e.g. gateway-router, db-cluster)
    message: str         # The raw content of the log line
