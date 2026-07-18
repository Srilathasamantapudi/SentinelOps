from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.core.config import settings
from app.core.database import engine, Base
# Import all models to ensure they are registered on Base metadata
from app.infrastructure.db.models.user_model import UserModel
from app.infrastructure.db.models.incident_model import IncidentModel, IncidentTimelineModel
from app.infrastructure.db.models.alert_model import AlertHistoryModel
from app.infrastructure.db.models.anomaly_model import AnomalyModel
from app.infrastructure.db.models.recovery_model import RecoveryLogModel

from app.core.exceptions import (
    DomainException,
    EntityNotFoundException,
    EntityAlreadyExistsException,
    AuthenticationException,
    UnauthorizedException,
    ValidationException,
)
from app.interface.api.v1.router import api_router
from sqlalchemy.exc import IntegrityError

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup tasks: Create database tables if they do not exist
    Base.metadata.create_all(bind=engine)
    yield
    # Shutdown tasks: connection pools cleanup


app = FastAPI(
    title="SentinelOps API",
    description="SentinelOps – Cloud Reliability & Incident Management Platform Backend API",
    version="1.0.0",
    lifespan=lifespan,
)

# Configure CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Exception handlers mapping domain exceptions to HTTP responses
@app.exception_handler(EntityNotFoundException)
async def entity_not_found_handler(request: Request, exc: EntityNotFoundException):
    return JSONResponse(
        status_code=404,
        content={"detail": exc.message, "error_type": "NOT_FOUND"},
    )

@app.exception_handler(EntityAlreadyExistsException)
async def entity_already_exists_handler(request: Request, exc: EntityAlreadyExistsException):
    return JSONResponse(
        status_code=409,
        content={"detail": exc.message, "error_type": "CONFLICT"},
    )

@app.exception_handler(AuthenticationException)
async def authentication_exception_handler(request: Request, exc: AuthenticationException):
    return JSONResponse(
        status_code=401,
        content={"detail": exc.message, "error_type": "UNAUTHORIZED"},
    )

@app.exception_handler(UnauthorizedException)
async def unauthorized_exception_handler(request: Request, exc: UnauthorizedException):
    return JSONResponse(
        status_code=403,
        content={"detail": exc.message, "error_type": "FORBIDDEN"},
    )

@app.exception_handler(ValidationException)
async def validation_exception_handler(request: Request, exc: ValidationException):
    return JSONResponse(
        status_code=422,
        content={"detail": exc.message, "error_type": "VALIDATION_ERROR"},
    )

@app.exception_handler(DomainException)
async def general_domain_exception_handler(request: Request, exc: DomainException):
    return JSONResponse(
        status_code=400,
        content={"detail": exc.message, "error_type": "BAD_REQUEST"},
    )

@app.exception_handler(IntegrityError)
async def integrity_error_handler(request: Request, exc: IntegrityError):
    error_msg = str(exc.orig) if exc.orig else ""
    detail = "Database integrity constraint violation"
    if "already exists" in error_msg or "duplicate key" in error_msg or "unique constraint" in error_msg:
        detail = "A user with this email address is already registered."
        return JSONResponse(
            status_code=409,
            content={"detail": detail, "error_type": "CONFLICT"},
        )
    return JSONResponse(
        status_code=400,
        content={"detail": detail, "error_type": "BAD_REQUEST"},
    )


# Root status health check
@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "service": "SentinelOps API",
        "environment": settings.ENVIRONMENT,
    }

# Register the API routes
app.include_router(api_router, prefix="/api/v1")
