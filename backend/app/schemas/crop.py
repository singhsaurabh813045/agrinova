"""Pydantic contracts for crop recommendation."""

from __future__ import annotations

from pydantic import Field

from .common import ApiModel, ModelSummary, ShapContribution


class CropRecommendRequest(ApiModel):
    n: float = Field(..., ge=0, le=300, description="Soil nitrogen (kg/ha)")
    p: float = Field(..., ge=0, le=300, description="Soil phosphorus (kg/ha)")
    k: float = Field(..., ge=0, le=300, description="Soil potassium (kg/ha)")
    temperature: float = Field(..., ge=-10, le=60, description="Mean temperature (°C)")
    humidity: float = Field(..., ge=0, le=100, description="Relative humidity (%)")
    ph: float = Field(..., ge=0, le=14, description="Soil pH")
    rainfall: float = Field(..., ge=0, le=5000, description="Seasonal rainfall (mm)")
    top_k: int = Field(5, ge=1, le=10, description="Number of ranked crops to return")


class CropRecommendation(ApiModel):
    rank: int
    crop_id: str
    crop: str
    local_name: str
    icon: str
    probability: float
    confidence: float
    shap_contributions: list[ShapContribution]
    reasons: list[str]
    cautions: list[str]


class CropRecommendResponse(ApiModel):
    inputs: dict[str, float]
    recommendations: list[CropRecommendation]
    model: ModelSummary
    generated_at: str
    disclaimer: str
    explanation_status: str
