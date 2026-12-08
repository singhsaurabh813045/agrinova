"""Pydantic contracts for irrigation-need prediction."""

from __future__ import annotations

from pydantic import Field

from .common import ApiModel, ModelSummary


class IrrigationPredictRequest(ApiModel):
    soil_type: str = Field(..., min_length=1)
    soil_ph: float = Field(..., ge=0, le=14)
    soil_moisture: float = Field(..., ge=0, le=100)
    organic_carbon: float = Field(..., ge=0, le=10)
    electrical_conductivity: float = Field(..., ge=0, le=20)
    temperature_c: float = Field(..., ge=-10, le=60)
    humidity: float = Field(..., ge=0, le=100)
    rainfall_mm: float = Field(..., ge=0, le=5000)
    sunlight_hours: float = Field(..., ge=0, le=24)
    wind_speed_kmh: float = Field(..., ge=0, le=200)
    crop_type: str = Field(..., min_length=1)
    crop_growth_stage: str = Field(..., min_length=1)
    season: str = Field(..., min_length=1)
    irrigation_type: str = Field(..., min_length=1)
    water_source: str = Field(..., min_length=1)
    field_area_hectare: float = Field(..., gt=0, le=1_000_000)
    mulching_used: str = Field(..., min_length=1)
    previous_irrigation_mm: float = Field(..., ge=0, le=1000)
    region: str = Field(..., min_length=1)


class IrrigationPredictResponse(ApiModel):
    inputs: dict[str, float | str]
    irrigation_need: str
    action: str
    confidence: float
    class_probabilities: dict[str, float]
    model: ModelSummary
    generated_at: str
    disclaimer: str
