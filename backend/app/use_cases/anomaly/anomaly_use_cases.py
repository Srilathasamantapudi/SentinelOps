import datetime
import random
from typing import List, Optional, Dict, Any

from app.domain.entities.anomaly import Anomaly
from app.domain.repositories.anomaly_repo import AnomalyRepository
from app.domain.repositories.incident_repo import IncidentRepository
from app.use_cases.telemetry.get_metrics import GenerateTelemetryUseCase
from app.use_cases.anomaly.detector import ZScoreAnomalyDetector
from app.use_cases.incidents.incidents_use_cases import CreateIncidentUseCase

class ListAnomaliesUseCase:
    """Lists historical anomaly logs from database."""
    
    def __init__(self, repo: AnomalyRepository):
        self.repo = repo

    def execute(self, limit: int = 50) -> List[Anomaly]:
        return self.repo.get_all(limit)


class EvaluateAnomaliesUseCase:
    """Orchestrates diagnostic sweeps on telemetry streams using the Z-Score engine."""

    def __init__(self, anomaly_repo: AnomalyRepository, incident_repo: IncidentRepository):
        self.anomaly_repo = anomaly_repo
        self.incident_repo = incident_repo
        self.detector = ZScoreAnomalyDetector(threshold=2.0)
        self.telemetry_generator = GenerateTelemetryUseCase()
        self.incident_spawner = CreateIncidentUseCase(incident_repo)

    def execute(self, force_anomaly_type: Optional[str] = None) -> Dict[str, Any]:
        # Capture current live telemetry metrics
        current_metrics = self.telemetry_generator.execute()

        # Map current readings
        metrics_values = {
            "CPU": current_metrics.cpu_usage,
            "Memory": current_metrics.ram_usage,
            "Network": current_metrics.network_in,
            "ResponseTime": current_metrics.response_time
        }

        # Inject anomaly inputs for interactive UI testing
        if force_anomaly_type == "CPU":
            metrics_values["CPU"] = 96.5
        elif force_anomaly_type == "Memory":
            metrics_values["Memory"] = 98.2
        elif force_anomaly_type == "Network":
            metrics_values["Network"] = 48.5
            metrics_values["CPU"] = 92.0  # Link CPU + Network to trigger DDoS prediction
        elif force_anomaly_type == "ResponseTime":
            metrics_values["ResponseTime"] = 850.0

        # Construct historical baseline data (simulating stable container benchmarks)
        baselines = {
            "CPU": [round(random.uniform(30.0, 52.0), 1) for _ in range(15)],
            "Memory": [round(random.uniform(50.0, 64.0), 1) for _ in range(15)],
            "Network": [round(random.uniform(8.0, 16.0), 1) for _ in range(15)],
            "ResponseTime": [round(random.uniform(40.0, 78.0), 1) for _ in range(15)]
        }

        anomalies_detected = []
        confidences = {}

        # Evaluate each metric against baseline stddev
        for metric, val in metrics_values.items():
            is_anomaly, confidence = self.detector.evaluate_metric(val, baselines[metric])
            confidences[metric] = confidence
            
            if is_anomaly:
                anomalies_detected.append({
                    "metric": metric,
                    "value": val,
                    "confidence": confidence
                })

        # Calculate failures prediction
        prediction = self.detector.predict_failure(confidences)

        # Write high confidence (>80%) anomalies to DB and raise incidents
        saved_anomalies = []
        for det in anomalies_detected:
            if det["confidence"] > 80.0:
                anomaly_entity = Anomaly(
                    metric_type=det["metric"],
                    value=det["value"],
                    confidence_score=det["confidence"],
                    prediction=prediction,
                    created_at=datetime.datetime.utcnow()
                )
                saved = self.anomaly_repo.save(anomaly_entity)
                saved_anomalies.append(saved)

                # Generate incident ticket automatically
                title = f"AI Outage Alert: anomalous {det['metric']} metrics detected"
                description = (
                    f"[AI-Anomaly-Detector] Fired automatically. anomalous {det['metric']} reading: {det['value']} "
                    f"spiked beyond baseline standard deviations (Confidence: {det['confidence']}%). "
                    f"Failure Prediction: {prediction}"
                )
                severity = "Critical" if det["confidence"] > 90.0 else "High"
                self.incident_spawner.execute(title, description, severity)

        return {
            "metrics": metrics_values,
            "confidences": confidences,
            "anomalies": anomalies_detected,
            "prediction": prediction,
            "saved": len(saved_anomalies) > 0
        }
