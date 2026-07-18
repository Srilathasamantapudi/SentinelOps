import math
from typing import List, Dict, Tuple

class ZScoreAnomalyDetector:
    """Mathematical rolling Z-Score and statistical anomaly detector."""

    def __init__(self, threshold: float = 2.0):
        # Z-Score of 2.0 flags items beyond 2 standard deviations (approx 95% confidence interval)
        self.threshold = threshold

    def _mean(self, data: List[float]) -> float:
        if not data:
            return 0.0
        return sum(data) / len(data)

    def _std_dev(self, data: List[float], mean: float) -> float:
        if len(data) <= 1:
            return 0.0
        variance = sum((x - mean) ** 2 for x in data) / (len(data) - 1)
        return math.sqrt(variance)

    def evaluate_metric(self, current_value: float, history: List[float]) -> Tuple[bool, float]:
        """
        Evaluate a single metric against historical values using Z-Score statistics.
        Returns: (is_anomaly, confidence_score_percentage).
        """
        if len(history) < 3:
            return False, 0.0

        mean = self._mean(history)
        std = self._std_dev(history, mean)

        # Avoid division by zero if standard deviation is zero
        if std == 0:
            return False, 0.0

        z_score = abs(current_value - mean) / std
        is_anomaly = z_score > self.threshold

        # Map Z-Score to confidence percentage (scale up to 100%)
        # Z-score of threshold (e.g. 2.0) -> ~60% confidence. Z-score >= 3.0 -> ~100% confidence.
        confidence = min(100.0, max(0.0, (z_score / (self.threshold * 1.5)) * 100.0))

        return is_anomaly, round(confidence, 1)

    def predict_failure(self, anomalies_confidence: Dict[str, float]) -> str:
        """
        Analyze anomalous metric configurations to predict specific system failures.
        """
        cpu_conf = anomalies_confidence.get("CPU", 0.0)
        ram_conf = anomalies_confidence.get("Memory", 0.0)
        traffic_conf = anomalies_confidence.get("Network", 0.0)
        rt_conf = anomalies_confidence.get("ResponseTime", 0.0)

        predictions = []

        if ram_conf > 75.0:
            predictions.append("Potential Out-of-Memory (OOM) container cluster crash.")
        if cpu_conf > 70.0 and traffic_conf > 70.0:
            predictions.append("High risk of gateway depletion due to external traffic surge or DDoS spike.")
        if rt_conf > 80.0 and cpu_conf < 40.0:
            predictions.append("Potential database connection starvation / thread locks.")
        if cpu_conf > 80.0 and ram_conf > 80.0:
            predictions.append("General node metrics resource saturation. Cluster rescheduling recommended.")

        return " | ".join(predictions) if predictions else "All systems operating within baseline parameters."
