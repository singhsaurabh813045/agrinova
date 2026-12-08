"""FastAPI route for crop-yield prediction."""

from __future__ import annotations

from fastapi import APIRouter

from backend.app.schemas.yield_schema import YieldPredictRequest, YieldPredictResponse
from backend.app.services.yield_service import predict

router = APIRouter(prefix="/api/yield", tags=["yield"])


@router.post("/predict", response_model=YieldPredictResponse)
def yield_predict(payload: YieldPredictRequest) -> dict:
    """Predict dataset-reported yield and an empirical uncertainty band."""
    return predict(payload.model_dump())
