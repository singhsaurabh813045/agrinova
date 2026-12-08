"""FastAPI route for fertilizer recommendation."""

from __future__ import annotations

from fastapi import APIRouter

from backend.app.schemas.fertilizer import (
    FertilizerRecommendRequest,
    FertilizerRecommendResponse,
)
from backend.app.services.fertilizer_service import recommend

router = APIRouter(prefix="/api/fertilizer", tags=["fertilizer"])


@router.post("/recommend", response_model=FertilizerRecommendResponse)
def fertilizer_recommend(payload: FertilizerRecommendRequest) -> dict:
    """Rank fertilizer classes for the supplied soil and crop context."""
    return recommend(payload.model_dump())
