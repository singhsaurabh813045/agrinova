"""Irrigation-need classification with a scheduling-only safety caveat."""

from __future__ import annotations

import logging

import numpy as np
import pandas as pd

from backend.app.services.registry import registry
from backend.app.utils.validation import require_option
from ml.preprocessing.common import utc_now
from ml.preprocessing.irrigation import MODEL_FEATURES

logger = logging.getLogger(__name__)

DISCLAIMER = (
    "This public dataset appears to be simulated, not field-measured. The output "
    "is a Low / Medium / High scheduling class, not a millimetre or litre "
    "prescription. Simulated labels can make probabilities look extremely "
    "confident; treat them as a scheduling aid, not calibrated field certainty. "
    "Check root-zone moisture, local evapotranspiration and rainfall before irrigating."
)

PROBABILITY_NOTE = (
    "Random Forest class probability over Low / Medium / High irrigation need. "
    "Class weights were used during training because the High class is rare."
)


def _model_summary() -> dict:
    metadata = registry.get_metadata("irrigation")
    return {
        "algorithm": metadata.get("algorithm", "unknown"),
        "version": metadata.get("version", "unknown"),
        "trained_at": metadata.get("trained_at"),
        "task": "classification",
        "probability_note": PROBABILITY_NOTE,
    }


def predict(payload: dict) -> dict:
    model = registry.get_model("irrigation")
    metadata = registry.get_metadata("irrigation")
    options = metadata.get("options", {})
    actions = metadata.get("irrigation_actions", {})

    soil_type = require_option(payload["soil_type"], options.get("soil_types", []), "soil_type")
    crop_type = require_option(payload["crop_type"], options.get("crops", []), "crop_type")
    growth_stage = require_option(
        payload["crop_growth_stage"], options.get("growth_stages", []), "crop_growth_stage"
    )
    season = require_option(payload["season"], options.get("seasons", []), "season")
    irrigation_type = require_option(
        payload["irrigation_type"], options.get("irrigation_types", []), "irrigation_type"
    )
    water_source = require_option(
        payload["water_source"], options.get("water_sources", []), "water_source"
    )
    mulching = require_option(
        payload["mulching_used"], options.get("mulching_options", []), "mulching_used"
    )
    region = require_option(payload["region"], options.get("regions", []), "region")

    features = {
        "Soil_Type": soil_type,
        "Soil_pH": float(payload["soil_ph"]),
        "Soil_Moisture": float(payload["soil_moisture"]),
        "Organic_Carbon": float(payload["organic_carbon"]),
        "Electrical_Conductivity": float(payload["electrical_conductivity"]),
        "Temperature_C": float(payload["temperature_c"]),
        "Humidity": float(payload["humidity"]),
        "Rainfall_mm": float(payload["rainfall_mm"]),
        "Sunlight_Hours": float(payload["sunlight_hours"]),
        "Wind_Speed_kmh": float(payload["wind_speed_kmh"]),
        "Crop_Type": crop_type,
        "Crop_Growth_Stage": growth_stage,
        "Season": season,
        "Irrigation_Type": irrigation_type,
        "Water_Source": water_source,
        "Field_Area_hectare": float(payload["field_area_hectare"]),
        "Mulching_Used": mulching,
        "Previous_Irrigation_mm": float(payload["previous_irrigation_mm"]),
        "Region": region,
    }
    X = pd.DataFrame([features])[MODEL_FEATURES]
    probabilities = np.asarray(model.predict_proba(X)[0], dtype=float)
    classes = metadata.get("classes") or list(model.classes_)
    indexed = sorted(
        ((str(classes[index]), float(probabilities[index])) for index in range(len(classes))),
        key=lambda item: item[1],
        reverse=True,
    )
    top_class, top_probability = indexed[0]

    return {
        "inputs": {key: value for key, value in features.items()},
        "irrigation_need": top_class,
        "action": actions.get(
            top_class,
            "Check root-zone soil moisture and local weather before scheduling irrigation.",
        ),
        "confidence": round(top_probability, 4),
        "class_probabilities": {name: round(value, 4) for name, value in indexed},
        "model": _model_summary(),
        "generated_at": utc_now(),
        "disclaimer": DISCLAIMER,
    }
