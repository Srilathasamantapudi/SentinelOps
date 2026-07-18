from fastapi import APIRouter
from app.interface.api.v1.endpoints import auth, telemetry, incidents_endpoints, logs, alerts_endpoints, anomaly_endpoints, recovery_endpoints

api_router = APIRouter()

# Attach API endpoints modules
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(telemetry.router, prefix="/telemetry", tags=["Telemetry"])
api_router.include_router(incidents_endpoints.router, prefix="/incidents", tags=["Incidents"])
api_router.include_router(logs.router, prefix="/logs", tags=["Logs"])
api_router.include_router(alerts_endpoints.router, prefix="/alerts", tags=["Alerts"])
api_router.include_router(anomaly_endpoints.router, prefix="/anomalies", tags=["Anomalies"])
api_router.include_router(recovery_endpoints.router, prefix="/recovery", tags=["Recovery"])
