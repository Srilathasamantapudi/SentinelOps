import asyncio
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import Optional
from dataclasses import asdict

from app.use_cases.logs.query_logs import QueryLogsUseCase

router = APIRouter()
logs_use_case = QueryLogsUseCase()

@router.get("/")
async def get_logs(
    level: Optional[str] = None,
    service: Optional[str] = None,
    q: Optional[str] = None,
    limit: int = 50
):
    """Query logs with level and service filters and search queries."""
    records = logs_use_case.execute(level=level, service=service, search_query=q, limit=limit)
    return [asdict(r) for r in records]

@router.websocket("/stream")
async def logs_stream(
    websocket: WebSocket,
    level: Optional[str] = None,
    service: Optional[str] = None,
    q: Optional[str] = None
):
    """WebSocket pipeline streaming real-time log updates to active dashboards."""
    await websocket.accept()
    try:
        while True:
            # Generate a dynamic stream item using the usecase generator
            log = logs_use_case._generate_mock_log(level=level, service=service)
            
            # Apply search filter if specified
            if not q or q.lower() in log.message.lower():
                await websocket.send_json(asdict(log))
                
            # Stream logs every 1 second
            await asyncio.sleep(1.0)
    except WebSocketDisconnect:
        # Connection closed by client
        pass
    except Exception:
        try:
            await websocket.close()
        except RuntimeError:
            pass
