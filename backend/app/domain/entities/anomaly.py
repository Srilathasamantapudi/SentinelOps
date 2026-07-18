from dataclasses import dataclass
from datetime import datetime
from typing import Optional

@dataclass
class Anomaly:
    metric_type: str         # CPU, Memory, Network, ResponseTime
    value: float
    confidence_score: float  # Confidence level (0 to 100)
    prediction: str          # Predicted system impact failure description
    created_at: datetime
    id: Optional[int] = None
