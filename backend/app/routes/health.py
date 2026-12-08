"""Health route used by the frontend and deployment checks."""

from __future__ import annotations

from fastapi import APIRouter

from backend.app.config import APP_NAME, APP_VERSION, MODEL_KEYS
from backend.app.schemas.common import HealthResponse
from backend.app.services.registry import registry
from ml.preprocessing.common import utc_now

router = APIRouter(tags=["health"])


@router.get("/api/health", response_model=HealthResponse)
def health() -> dict:
    loaded = registry.models
    if len(loaded) == len(MODEL_KEYS):
        status = "ok"
    elif loaded:
        status = "degraded"
    else:
        status = "unavailable"
    return {
        "status": status,
        "service": APP_NAME,
        "version": APP_VERSION,
        "models_loaded": len(loaded),
        "models_expected": len(MODEL_KEYS),
        "models": {key: key in loaded for key in MODEL_KEYS},
        "timestamp": utc_now(),
    }
