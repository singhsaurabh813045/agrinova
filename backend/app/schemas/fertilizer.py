"""Pydantic contracts for fertilizer recommendation."""

from __future__ import annotations

from pydantic import Field

from .common import ApiModel, ModelSummary


class FertilizerRecommendRequest(ApiModel):
    soil_type: str = Field(..., min_length=1)
    soil_ph: float = Field(..., ge=0, le=14)
    soil_moisture: float = Field(..., ge=0, le=100)
    organic_carbon: float = Field(..., ge=0, le=10)
    electrical_conductivity: float = Field(..., ge=0, le=20)
    nitrogen_level: float = Field(..., ge=0, le=300)
    phosphorus_level: float = Field(..., ge=0, le=300)
    potassium_level: float = Field(..., ge=0, le=300)
    temperature: float = Field(..., ge=-10, le=60)
    humidity: float = Field(..., ge=0, le=100)
    rainfall: float = Field(..., ge=0, le=5000)
    crop_type: str = Field(..., min_length=1)
    crop_growth_stage: str = Field(..., min_length=1)
    season: str = Field(..., min_length=1)
    irrigation_type: str = Field(..., min_length=1)
    previous_crop: str = Field(..., min_length=1)
    region: str = Field(..., min_length=1)
    fertilizer_used_last_season: float = Field(..., ge=0, le=2000)
    yield_last_season: float = Field(..., ge=0, le=100)
    top_k: int = Field(3, ge=1, le=7)


class FertilizerOption(ApiModel):
    fertilizer: str
    probability: float
    confidence: float
    note: str


class FertilizerRecommendResponse(ApiModel):
    inputs: dict[str, float | str]
    recommendations: list[FertilizerOption]
    model: ModelSummary
    generated_at: str
    disclaimer: str
