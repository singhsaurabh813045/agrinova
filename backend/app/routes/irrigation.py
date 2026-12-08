"""FastAPI route for irrigation-need prediction."""

from __future__ import annotations

from fastapi import APIRouter

from backend.app.schemas.irrigation import (
    IrrigationPredictRequest,
    IrrigationPredictResponse,
)
from backend.app.services.irrigation_service import predict

router = APIRouter(prefix="/api/irrigation", tags=["irrigation"])


@router.post("/predict", response_model=IrrigationPredictResponse)
def irrigation_predict(payload: IrrigationPredictRequest) -> dict:
    """Classify irrigation need as Low, Medium or High."""
    return predict(payload.model_dump())
