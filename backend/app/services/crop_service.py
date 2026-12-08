"""Crop-recommendation inference: probability ranking plus per-class SHAP."""

from __future__ import annotations

import logging

import numpy as np
import pandas as pd

from backend.app.services.registry import ModelUnavailable, registry
from backend.app.utils.crop_meta import crop_meta
from ml.preprocessing.common import utc_now
from ml.preprocessing.crop import (
    FEATURE_DISPLAY,
    FEATURE_UNITS,
    MODEL_FEATURES,
    add_crop_features,
    human_input_value,
)

logger = logging.getLogger(__name__)

PROBABILITY_NOTE = (
    "Random Forest class probability over 22 crops. It is a model ranking, "
    "not a guaranteed field outcome."
)
DISCLAIMER = (
    "AgriNova ranks crops from the soil and climate values you provide. "
    "It does not account for variety choice, market access, pest history, "
    "irrigation reliability or local extension advice. Confirm the final "
    "choice with your KVK or agriculture officer."
)


def _round(value: float, digits: int = 4) -> float:
    return round(float(value), digits)


def _model_summary() -> dict:
    metadata = registry.get_metadata("crop")
    return {
        "algorithm": metadata.get("algorithm", "unknown"),
        "version": metadata.get("version", "unknown"),
        "trained_at": metadata.get("trained_at"),
        "task": "classification",
        "probability_note": PROBABILITY_NOTE,
    }


def _input_values(row: pd.DataFrame) -> dict[str, float]:
    record = row.iloc[0].to_dict()
    return {name: float(record[name]) for name in MODEL_FEATURES}


def _decorate_contributions(raw: list[dict], values: dict[str, float]) -> list[dict]:
    decorated = []
    for item in raw:
        feature = item["feature"]
        value = values.get(feature)
        decorated.append(
            {
                "feature": feature,
                "display_name": FEATURE_DISPLAY.get(feature, feature.replace("_", " ").title()),
                "contribution": _round(item["contribution"], 5),
                "direction": item["direction"],
                "input_value": None if value is None else _round(value, 3),
                "unit": FEATURE_UNITS.get(feature, ""),
                "formatted_value": None
                if value is None
                else human_input_value(feature, value),
            }
        )
    return decorated


def _build_reasons_and_cautions(
    crop_name: str,
    probability: float,
    contributions: list[dict],
    *,
    explanation_available: bool,
) -> tuple[list[str], list[str]]:
    reasons: list[str] = []
    cautions: list[str] = []

    if explanation_available:
        supporting = [item for item in contributions if item["contribution"] > 0]
        opposing = [item for item in contributions if item["contribution"] < 0]
        for item in supporting[:2]:
            reasons.append(
                f"{item['display_name']} ({item['formatted_value']}) pushed the "
                f"model probability for {crop_name} upward."
            )
        for item in opposing[:1]:
            cautions.append(
                f"{item['display_name']} ({item['formatted_value']}) pulled the "
                f"model probability for {crop_name} downward."
            )
    else:
        reasons.append(
            f"The model ranked {crop_name} with {probability * 100:.1f}% probability "
            "without a SHAP explanation for this request."
        )

    if probability < 0.5:
        cautions.append(
            f"Model confidence is {probability * 100:.1f}%; compare the next ranked "
            "crops rather than treating this as a clear winner."
        )
    cautions.append(
        "The model only sees seven soil and climate features; it cannot confirm "
        "variety suitability, water reliability or market demand."
    )
    return reasons[:3], cautions[:3]


def recommend(payload: dict) -> dict:
    model = registry.get_model("crop")
    metadata = registry.get_metadata("crop")
    classes = metadata.get("classes") or list(model.classes_)
    top_k = min(max(int(payload.get("top_k", 5)), 1), len(classes))

    row = pd.DataFrame(
        [
            {
                "N": payload["n"],
                "P": payload["p"],
                "K": payload["k"],
                "temperature": payload["temperature"],
                "humidity": payload["humidity"],
                "ph": payload["ph"],
                "rainfall": payload["rainfall"],
            }
        ]
    )
    engineered = add_crop_features(row)
    X = engineered[MODEL_FEATURES].astype(float)
    probabilities = np.asarray(model.predict_proba(X)[0], dtype=float)
    order = np.argsort(probabilities)[::-1][:top_k]

    values = _input_values(engineered)
    explanation_status = "available"
    explainer = registry.get_explainer("crop")
    shap_values = None
    try:
        from ml.inference.explain import class_contributions, compute_shap

        shap_values, _ = compute_shap(
            model,
            X,
            n_classes=len(classes),
            explainer=explainer,
        )
    except Exception:  # pragma: no cover - exercised only when SHAP is unavailable
        logger.exception("Could not compute crop SHAP values; returning probabilities only")
        explanation_status = "unavailable"
        class_contributions = None  # type: ignore[assignment]

    recommendations = []
    for rank, class_index in enumerate(order, start=1):
        class_index = int(class_index)
        crop_id = str(classes[class_index])
        meta = crop_meta(crop_id)
        probability = float(probabilities[class_index])
        contributions: list[dict] = []
        if explanation_status == "available" and shap_values is not None and class_contributions is not None:
            raw = class_contributions(
                shap_values,
                0,
                class_index,
                MODEL_FEATURES,
                raw_values=values,
                top_n=6,
            )
            contributions = _decorate_contributions(raw, values)
        reasons, cautions = _build_reasons_and_cautions(
            meta["name"],
            probability,
            contributions,
            explanation_available=explanation_status == "available",
        )
        recommendations.append(
            {
                "rank": rank,
                "crop_id": crop_id,
                "crop": meta["name"],
                "local_name": meta["local_name"],
                "icon": meta["icon"],
                "probability": _round(probability),
                "confidence": _round(probability),
                "shap_contributions": contributions,
                "reasons": reasons,
                "cautions": cautions,
            }
        )

    return {
        "inputs": {
            "n": float(payload["n"]),
            "p": float(payload["p"]),
            "k": float(payload["k"]),
            "temperature": float(payload["temperature"]),
            "humidity": float(payload["humidity"]),
            "ph": float(payload["ph"]),
            "rainfall": float(payload["rainfall"]),
            "top_k": top_k,
        },
        "recommendations": recommendations,
        "model": _model_summary(),
        "generated_at": utc_now(),
        "disclaimer": DISCLAIMER,
        "explanation_status": explanation_status,
    }


__all__ = ["recommend", "ModelUnavailable"]
