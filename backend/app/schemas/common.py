"""Shared Pydantic response pieces."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class ApiModel(BaseModel):
    model_config = ConfigDict(extra="ignore")


class ModelSummary(ApiModel):
    algorithm: str
    version: str
    trained_at: str | None = None
    task: str
    probability_note: str | None = None


class ShapContribution(ApiModel):
    feature: str
    display_name: str
    contribution: float
    direction: str
    input_value: float | None = None
    unit: str = ""
    formatted_value: str | None = None


class ModelMetrics(ApiModel):
    test: dict[str, Any] = Field(default_factory=dict)
    validation: dict[str, Any] = Field(default_factory=dict)


class HealthResponse(ApiModel):
    status: str
    service: str
    version: str
    models_loaded: int
    models_expected: int
    models: dict[str, bool]
    timestamp: str
