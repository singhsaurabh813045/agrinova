"""Inference-artifact and feature-engineering tests."""

from __future__ import annotations

import json

import joblib
import numpy as np
import pandas as pd

from ml.preprocessing.common import SAVED_MODEL_DIR, ensure_native_libs
from ml.preprocessing.crop import MODEL_FEATURES as CROP_FEATURES
from ml.preprocessing.crop import add_crop_features
from ml.preprocessing.yield_data import MODEL_FEATURES as YIELD_FEATURES
from ml.preprocessing.yield_data import add_yield_features

ensure_native_libs()


def metadata(key: str) -> dict:
    return json.loads((SAVED_MODEL_DIR / f"{key}_metadata.json").read_text(encoding="utf-8"))


def test_crop_feature_engineering_is_deterministic():
    raw = pd.DataFrame(
        [
            {
                "N": 90,
                "P": 40,
                "K": 40,
                "temperature": 25,
                "humidity": 80,
                "ph": 6.5,
                "rainfall": 200,
            }
        ]
    )
    features = add_crop_features(raw)
    assert features.loc[0, "nutrient_total"] == 170
    assert abs(features.loc[0, "temp_humidity"] - 20) < 1e-9
    assert features.loc[0, "ph_balance"] == 0
    assert features[CROP_FEATURES].shape == (1, len(CROP_FEATURES))


def test_crop_model_returns_normalised_probabilities_for_all_classes():
    model = joblib.load(SAVED_MODEL_DIR / "crop_model.joblib")
    raw = pd.DataFrame(
        [
            {
                "N": 90,
                "P": 40,
                "K": 40,
                "temperature": 25,
                "humidity": 80,
                "ph": 6.5,
                "rainfall": 200,
            }
        ]
    )
    features = add_crop_features(raw)[CROP_FEATURES].astype(float)
    probabilities = model.predict_proba(features)[0]
    assert len(probabilities) == len(metadata("crop")["classes"]) == 22
    assert abs(float(probabilities.sum()) - 1.0) < 1e-9


def test_yield_feature_engineering_and_model_output():
    raw = pd.DataFrame(
        [
            {
                "Crop": "Rice",
                "State": "West Bengal",
                "Season": "Kharif",
                "Crop_Year": 2019,
                "Annual_Rainfall": 1500,
                "Area": 1000,
                "Fertilizer": 120000,
                "Pesticide": 2000,
            }
        ]
    )
    engineered = add_yield_features(raw)
    assert "log_area" in engineered
    assert engineered.loc[0, "fertilizer_per_ha"] == 120
    model = joblib.load(SAVED_MODEL_DIR / "yield_model.joblib")
    prediction = float(model.predict(engineered[YIELD_FEATURES])[0])
    assert np.isfinite(prediction)
    assert prediction >= 0


def test_model_metadata_feature_lists_match_preprocessing():
    assert metadata("crop")["features"] == CROP_FEATURES
    assert metadata("yield")["features"] == YIELD_FEATURES
    assert metadata("fertilizer")["features"] == list(metadata("fertilizer")["features"])
    assert metadata("irrigation")["features"] == list(metadata("irrigation")["features"])


def test_fertilizer_and_irrigation_encoders_match_class_order():
    for key in ("fertilizer", "irrigation"):
        encoder = joblib.load(SAVED_MODEL_DIR / f"{key}_label_encoder.joblib")
        assert list(encoder.classes_) == metadata(key)["classes"]
