"""Fertilizer-class inference with an explicit synthetic-data caveat."""

from __future__ import annotations

import logging

import numpy as np
import pandas as pd

from backend.app.services.registry import registry
from backend.app.utils.validation import require_option
from ml.preprocessing.common import utc_now
from ml.preprocessing.fertilizer import MODEL_FEATURES

logger = logging.getLogger(__name__)

DISCLAIMER = (
    "This public dataset appears to be synthetically generated and its labels are "
    "not field-validated. The output is a demonstration of a classification "
    "pipeline, not a soil-test-based dose. Because the synthetic labels are close "
    "to deterministic, class probabilities can be extremely high and should not be "
    "read as calibrated field confidence. Confirm with a soil health card and a "
    "qualified agronomist before buying or applying fertilizer."
)

PROBABILITY_NOTE = (
    "Random Forest class probability over seven fertilizer classes. "
    "Class probability is not an application dose."
)


def _model_summary() -> dict:
    metadata = registry.get_metadata("fertilizer")
    return {
        "algorithm": metadata.get("algorithm", "unknown"),
        "version": metadata.get("version", "unknown"),
        "trained_at": metadata.get("trained_at"),
        "task": "classification",
        "probability_note": PROBABILITY_NOTE,
    }


def recommend(payload: dict) -> dict:
    model = registry.get_model("fertilizer")
    metadata = registry.get_metadata("fertilizer")
    options = metadata.get("options", {})
    notes = metadata.get("fertilizer_notes", {})

    soil_type = require_option(payload["soil_type"], options.get("soil_types", []), "soil_type")
    crop_type = require_option(payload["crop_type"], options.get("crops", []), "crop_type")
    growth_stage = require_option(
        payload["crop_growth_stage"], options.get("growth_stages", []), "crop_growth_stage"
    )
    season = require_option(payload["season"], options.get("seasons", []), "season")
    irrigation_type = require_option(
        payload["irrigation_type"], options.get("irrigation_types", []), "irrigation_type"
    )
    previous_crop = require_option(
        payload["previous_crop"], options.get("previous_crops", []), "previous_crop"
    )
    region = require_option(payload["region"], options.get("regions", []), "region")

    features = {
        "Soil_Type": soil_type,
        "Soil_pH": float(payload["soil_ph"]),
        "Soil_Moisture": float(payload["soil_moisture"]),
        "Organic_Carbon": float(payload["organic_carbon"]),
        "Electrical_Conductivity": float(payload["electrical_conductivity"]),
        "Nitrogen_Level": float(payload["nitrogen_level"]),
        "Phosphorus_Level": float(payload["phosphorus_level"]),
        "Potassium_Level": float(payload["potassium_level"]),
        "Temperature": float(payload["temperature"]),
        "Humidity": float(payload["humidity"]),
        "Rainfall": float(payload["rainfall"]),
        "Crop_Type": crop_type,
        "Crop_Growth_Stage": growth_stage,
        "Season": season,
        "Irrigation_Type": irrigation_type,
        "Previous_Crop": previous_crop,
        "Region": region,
        "Fertilizer_Used_Last_Season": float(payload["fertilizer_used_last_season"]),
        "Yield_Last_Season": float(payload["yield_last_season"]),
    }
    X = pd.DataFrame([features])[MODEL_FEATURES]
    probabilities = np.asarray(model.predict_proba(X)[0], dtype=float)
    classes = metadata.get("classes") or list(model.classes_)
    order = np.argsort(probabilities)[::-1]
    top_k = min(max(int(payload.get("top_k", 3)), 1), len(classes))

    recommendations = []
    for class_index in order[:top_k]:
        class_index = int(class_index)
        fertilizer = str(classes[class_index])
        probability = float(probabilities[class_index])
        note = notes.get(
            fertilizer,
            "Confirm the product, dose and timing against a soil test and the product label.",
        )
        recommendations.append(
            {
                "fertilizer": fertilizer,
                "probability": round(probability, 4),
                "confidence": round(probability, 4),
                "note": note,
            }
        )

    top_probability = recommendations[0]["probability"]
    if top_probability < 0.5:
        recommendations[0]["note"] = (
            f"Low top-class confidence ({top_probability * 100:.1f}%). "
            + recommendations[0]["note"]
        )

    return {
        "inputs": {key: value for key, value in features.items()},
        "recommendations": recommendations,
        "model": _model_summary(),
        "generated_at": utc_now(),
        "disclaimer": DISCLAIMER,
    }
