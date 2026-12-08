"""FastAPI route for crop recommendation."""

from __future__ import annotations

from fastapi import APIRouter

from backend.app.schemas.crop import CropRecommendRequest, CropRecommendResponse
from backend.app.services.crop_service import recommend

router = APIRouter(prefix="/api/crop", tags=["crop"])


@router.post("/recommend", response_model=CropRecommendResponse)
def crop_recommend(payload: CropRecommendRequest) -> dict:
    """Rank crops for a soil/climate profile and explain each shortlisted class."""
    return recommend(payload.model_dump())
