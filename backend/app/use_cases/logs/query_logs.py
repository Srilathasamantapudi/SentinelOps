import datetime
import random
import time
from typing import List, Optional
import requests

from app.domain.entities.log import LogRecord

class QueryLogsUseCase:
    """Use case to query Grafana Loki log database or simulate system logs."""

    def __init__(self, loki_url: str = "http://loki:3100"):
        # We query container name 'loki' directly within the docker compose network
        self.loki_url = loki_url
        self.services = ["gateway-router", "fastapi-backend", "sentinel-database", "alerts-aggregator"]
        self.log_templates = {
            "INFO": [
                "Connection established successfully to redis cache cluster.",
                "HTTP GET /api/v1/health returned status 200 OK.",
                "Database query execution completed in 3.5ms.",
                "JWT Token successfully verified for account credentials.",
                "Prometheus Alertmanager heartbeat checks succeeded.",
                "Cron scheduler sync rotations run executed successfully.",
                "Acknowledged incident alert INC-2 successfully."
            ],
            "WARN": [
                "Redis connection latency exceeded 80ms threshold.",
                "SQLAlchemy connection pool usage reached 85% capacity.",
                "Slow API route query detected on /api/v1/incidents.",
                "System memory allocations crossed 78% limit.",
                "Disk volume space consumed exceeds 75% threshold."
            ],
            "ERROR": [
                "PostgreSQL query failed: Unique violation on email constraint.",
                "WebSocket connection closed unexpectedly from client ID 42.",
                "Failed to post alert webhook payload to alertmanager.",
                "JWT token decoding failed: Access token signature expired.",
                "Failed to acquire database session lease: Connection timeout."
            ]
        }

    def _generate_mock_log(self, level: Optional[str] = None, service: Optional[str] = None) -> LogRecord:
        lvl = level if level else random.choice(["INFO", "INFO", "INFO", "WARN", "ERROR"])
        svc = service if service else random.choice(self.services)
        msg = random.choice(self.log_templates[lvl])
        timestamp = datetime.datetime.utcnow().isoformat() + "Z"
        return LogRecord(timestamp=timestamp, level=lvl, service=svc, message=msg)

    def execute(
        self,
        level: Optional[str] = None,
        service: Optional[str] = None,
        search_query: Optional[str] = None,
        limit: int = 50
    ) -> List[LogRecord]:
        try:
            # Query Loki if it is online
            logql = '{job="dockerlogs"}'
            if service:
                logql = f'{{job="dockerlogs", container="{service}"}}'
            if level:
                logql += f' |= "{level}"'
            if search_query:
                logql += f' |= "{search_query}"'
                
            response = requests.get(
                f"{self.loki_url}/loki/api/v1/query_range",
                params={"query": logql, "limit": limit},
                timeout=1.0  # short timeout to fail fast on fallback
            )
            
            if response.status_code == 200:
                data = response.json()
                records = []
                for result in data.get("data", {}).get("result", []):
                    stream_labels = result.get("stream", {})
                    svc_name = stream_labels.get("container", stream_labels.get("job", "unknown"))
                    for value in result.get("values", []):
                        timestamp_ns, log_line = value
                        
                        lvl = "INFO"
                        if "ERROR" in log_line.upper() or "FAIL" in log_line.upper():
                            lvl = "ERROR"
                        elif "WARN" in log_line.upper():
                            lvl = "WARN"
                        
                        dt = datetime.datetime.fromtimestamp(int(timestamp_ns) / 1e9)
                        records.append(LogRecord(
                            timestamp=dt.isoformat() + "Z",
                            level=lvl,
                            service=svc_name,
                            message=log_line.strip()
                        ))
                return sorted(records, key=lambda x: x.timestamp, reverse=True)[:limit]
        except Exception:
            # Gracefully handle Loki connection errors (such as local execution)
            pass

        # Generates fallback logs for local testing
        records = []
        for _ in range(limit):
            record = self._generate_mock_log(level=level, service=service)
            if search_query and search_query.lower() not in record.message.lower():
                continue
            records.append(record)
            
        return sorted(records, key=lambda x: x.timestamp, reverse=True)
