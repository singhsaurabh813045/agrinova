"""Pydantic contracts for yield prediction."""

from __future__ import annotations

from pydantic import Field

from .common import ApiModel, ModelSummary


class YieldPredictRequest(ApiModel):
    crop: str = Field(..., min_length=1, max_length=80)
    state: str = Field(..., min_length=1, max_length=80)
    season: str = Field(..., min_length=1, max_length=40)
    year: int = Field(..., ge=1997, le=2030)
    area: float = Field(..., gt=0, le=10_000_000, description="Area in hectares")
    annual_rainfall: float = Field(..., ge=0, le=7000, description="Annual rainfall (mm)")
    fertilizer: float = Field(..., ge=0, le=5_000_000_000, description="Fertilizer used (dataset units)")
    pesticide: float = Field(..., ge=0, le=100_000_000, description="Pesticide used (dataset units)")


class YieldPrediction(ApiModel):
    yield_t_per_ha: float
    lower_t_per_ha: float
    upper_t_per_ha: float
    interval_method: str
    confidence_flag: str
    context_note: str


class YieldPredictResponse(ApiModel):
    inputs: dict[str, float | str | int]
    prediction: YieldPrediction
    model: ModelSummary
    metrics: dict[str, float]
    generated_at: str
    limitations: list[str]
