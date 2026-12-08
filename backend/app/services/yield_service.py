"""Crop-yield inference with a validation-derived empirical interval."""

from __future__ import annotations

import logging

import numpy as np
import pandas as pd

from backend.app.services.registry import registry
from backend.app.utils.validation import require_option
from ml.preprocessing.common import utc_now
from ml.preprocessing.yield_data import MODEL_FEATURES, add_yield_features

logger = logging.getLogger(__name__)

DISCLAIMER = (
    "This is a state-aggregated statistical estimate, not a farm-level forecast. "
    "It does not use variety, soil test, irrigation method, pest pressure or "
    "management data. Use the interval as an empirical uncertainty band, not a "
    "guarantee."
)

PROBABILITY_NOTE = (
    "XGBoost regression on log yield. The 5th–95th percentile interval comes "
    "from validation-year residuals, not a probabilistic confidence guarantee."
)


def _model_summary() -> dict:
    metadata = registry.get_metadata("yield")
    return {
        "algorithm": metadata.get("algorithm", "unknown"),
        "version": metadata.get("version", "unknown"),
        "trained_at": metadata.get("trained_at"),
        "task": "regression",
        "probability_note": PROBABILITY_NOTE,
    }


def predict(payload: dict) -> dict:
    model = registry.get_model("yield")
    metadata = registry.get_metadata("yield")
    metrics = registry.get_metrics("yield")
    options = metadata.get("options", {})

    crop = require_option(payload["crop"], options.get("crops", []), "crop")
    state = require_option(payload["state"], options.get("states", []), "state")
    season = require_option(payload["season"], options.get("seasons", []), "season")
    year = int(payload["year"])
    max_year = int(options.get("years", [1997, 2019])[1])

    raw = pd.DataFrame(
        [
            {
                "Crop": crop,
                "State": state,
                "Season": season,
                "Crop_Year": year,
                "Annual_Rainfall": float(payload["annual_rainfall"]),
                "Area": float(payload["area"]),
                "Fertilizer": float(payload["fertilizer"]),
                "Pesticide": float(payload["pesticide"]),
            }
        ]
    )
    engineered = add_yield_features(raw)
    X = engineered[MODEL_FEATURES]
    prediction = float(np.asarray(model.predict(X)).reshape(-1)[0])
    prediction = max(prediction, 0.0)

    interval = metadata.get("interval_log_residual_5_95") or [-0.25, 0.25]
    log_prediction = float(np.log1p(prediction))
    lower = max(0.0, float(np.expm1(log_prediction + float(interval[0]))))
    upper = max(lower, float(np.expm1(log_prediction + float(interval[1]))))

    within_year_range = year <= max_year
    confidence_flag = "within_year_coverage" if within_year_range else "year_extrapolation"
    if within_year_range:
        context_note = (
            f"State-level estimate for {crop} in {state} during {season}. "
            "The model was fitted through 2018 and evaluated once on 2019; "
            f"both are within the dataset's {max_year} ceiling."
        )
    else:
        context_note = (
            f"{year} is beyond the dataset's {max_year} ceiling. The model treats "
            "year as a numeric feature and cannot learn a genuine future trend, "
            "so treat this value as a scenario, not a forecast."
        )

    test_metrics = metrics.get("test", {})
    numeric_metrics = {
        key: float(value)
        for key, value in test_metrics.items()
        if isinstance(value, (int, float)) and key in {"mae", "rmse", "r2", "n"}
    }
    return {
        "inputs": {
            "crop": crop,
            "state": state,
            "season": season,
            "year": year,
            "area": float(payload["area"]),
            "annual_rainfall": float(payload["annual_rainfall"]),
            "fertilizer": float(payload["fertilizer"]),
            "pesticide": float(payload["pesticide"]),
        },
        "prediction": {
            "yield_t_per_ha": round(prediction, 3),
            "lower_t_per_ha": round(lower, 3),
            "upper_t_per_ha": round(upper, 3),
            "interval_method": metadata.get(
                "interval_method",
                "Empirical 5th–95th percentile of validation log-residuals.",
            ),
            "confidence_flag": confidence_flag,
            "context_note": context_note,
        },
        "model": _model_summary(),
        "metrics": numeric_metrics,
        "generated_at": utc_now(),
        "limitations": metadata.get("limitations", []),
    }
