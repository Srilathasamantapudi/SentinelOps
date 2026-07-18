import asyncio
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.use_cases.telemetry.get_metrics import GenerateTelemetryUseCase
from dataclasses import asdict

router = APIRouter()

# Instantiate single generator to maintain consistent start time
telemetry_generator = GenerateTelemetryUseCase()

@router.get("/metrics")
async def get_http_metrics():
    """Backup HTTP endpoint to poll current system telemetry stats."""
    metrics = telemetry_generator.execute()
    return asdict(metrics)

@router.websocket("/ws")
async def telemetry_websocket(websocket: WebSocket):
    """WebSocket stream broadcasting live JSON metrics every 2 seconds."""
    await websocket.accept()
    try:
        while True:
            metrics = telemetry_generator.execute()
            await websocket.send_json(asdict(metrics))
            await asyncio.sleep(2)
    except WebSocketDisconnect:
        # Client disconnected or closed tab
        pass
    except Exception:
        # Close connection gracefully on unforeseen runtime errors
        try:
            await websocket.close()
        except RuntimeError:
            pass
