"""SHAP helpers shared by training and FastAPI inference.

The functions accept a fitted scikit-learn Pipeline. They handle the two common
SHAP output shapes: a list of per-class arrays (older versions) and a 3-D array
(newer versions). Multiclass values are normalised to
``(n_samples, n_features, n_classes)``.
"""

from __future__ import annotations

import logging
from typing import Any

import numpy as np

logger = logging.getLogger(__name__)


def _model_and_transform(pipeline, X):
    model = pipeline.steps[-1][1]
    preprocessor = pipeline[:-1]
    if len(preprocessor.steps) == 0:
        return model, np.asarray(X)
    transformed = preprocessor.transform(X)
    if hasattr(transformed, "toarray"):
        transformed = transformed.toarray()
    return model, np.asarray(transformed)


def _normalise_values(values: Any, n_classes: int | None) -> np.ndarray:
    if hasattr(values, "values"):
        values = values.values
    if isinstance(values, list):
        values = np.stack(values, axis=-1)
    values = np.asarray(values)
    if values.ndim == 2:
        return values
    if values.ndim != 3:
        raise ValueError(f"Unsupported SHAP shape: {values.shape}")
    if n_classes is not None and values.shape[-1] == n_classes:
        return values
    if n_classes is not None and values.shape[0] == n_classes:
        return np.transpose(values, (1, 2, 0))
    return values


def make_explainer(pipeline):
    """Create a cached-friendly SHAP explainer for a fitted pipeline."""
    import shap

    model = pipeline.steps[-1][1]
    if hasattr(model, "get_booster") or model.__class__.__name__ in {
        "RandomForestClassifier",
        "RandomForestRegressor",
        "ExtraTreesClassifier",
        "ExtraTreesRegressor",
        "DecisionTreeClassifier",
        "DecisionTreeRegressor",
        "XGBClassifier",
        "XGBRegressor",
    }:
        return shap.TreeExplainer(model)
    return None


def compute_shap(
    pipeline,
    X,
    *,
    n_classes: int | None = None,
    explainer=None,
) -> tuple[np.ndarray, Any]:
    """Return normalised SHAP values and the explainer used."""
    import shap

    model, transformed = _model_and_transform(pipeline, X)
    if explainer is None:
        explainer = make_explainer(pipeline)
    if explainer is None:
        if model.__class__.__name__ in {"LogisticRegression", "LinearRegression", "Ridge", "Lasso"}:
            explainer = shap.LinearExplainer(model, transformed)
        else:
            # Kernel SHAP is slow; use a small background sample only when needed.
            background = shap.sample(transformed, min(50, len(transformed)))
            explainer = shap.KernelExplainer(model.predict_proba, background)
    values = explainer.shap_values(transformed)
    return _normalise_values(values, n_classes), explainer


def global_importance(values: np.ndarray) -> tuple[np.ndarray, np.ndarray | None]:
    """Mean absolute SHAP value per feature, plus per-class importance if available."""
    if values.ndim == 2:
        return np.abs(values).mean(axis=0), None
    per_class = np.abs(values).mean(axis=0)
    return per_class.mean(axis=1), per_class


def class_contributions(
    values: np.ndarray,
    row_index: int,
    class_index: int,
    feature_names: list[str],
    raw_values: dict[str, float] | None = None,
    top_n: int = 5,
) -> list[dict[str, Any]]:
    if values.ndim == 2:
        row = values[row_index]
    else:
        row = values[row_index, :, class_index]
    order = np.argsort(np.abs(row))[::-1][:top_n]
    result = []
    for index in order:
        name = feature_names[index] if index < len(feature_names) else f"feature_{index}"
        contribution = float(row[index])
        result.append(
            {
                "feature": name,
                "contribution": contribution,
                "direction": "supports" if contribution >= 0 else "reduces",
                "input_value": None if raw_values is None else raw_values.get(name),
            }
        )
    return result


def global_importance_rows(
    values: np.ndarray,
    feature_names: list[str],
    *,
    top_n: int = 20,
) -> list[dict[str, Any]]:
    importance, per_class = global_importance(values)
    order = np.argsort(importance)[::-1][:top_n]
    rows = []
    for index in order:
        row = {
            "feature": feature_names[index] if index < len(feature_names) else f"feature_{index}",
            "importance": float(importance[index]),
        }
        if per_class is not None:
            row["per_class"] = [float(v) for v in per_class[index]]
        rows.append(row)
    return rows
