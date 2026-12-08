"""Model registry: load every persisted pipeline once at application startup."""

from __future__ import annotations

import json
import logging
import threading
from pathlib import Path
from typing import Any

import joblib

from backend.app.config import MODEL_KEYS, PLOT_DIR, SAVED_MODEL_DIR
from ml.preprocessing.common import ensure_native_libs

ensure_native_libs()

logger = logging.getLogger(__name__)


class ModelUnavailable(RuntimeError):
    """Raised when an endpoint needs a model that did not load."""


def _read_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


class ModelRegistry:
    def __init__(self) -> None:
        self.models: dict[str, Any] = {}
        self.encoders: dict[str, Any] = {}
        self.metadata: dict[str, dict[str, Any]] = {}
        self.metrics: dict[str, dict[str, Any]] = {}
        self.options: dict[str, Any] = {}
        self.index: dict[str, Any] = {}
        self.explainers: dict[str, Any] = {}
        self.loaded = False
        self.errors: dict[str, str] = {}
        self._lock = threading.RLock()

    def load_all(self) -> None:
        with self._lock:
            self.models.clear()
            self.encoders.clear()
            self.metadata.clear()
            self.metrics.clear()
            self.errors.clear()
            self.explainers.clear()
            index_path = SAVED_MODEL_DIR / "model_index.json"
            options_path = SAVED_MODEL_DIR / "options.json"
            if index_path.exists():
                self.index = _read_json(index_path)
            if options_path.exists():
                self.options = _read_json(options_path)
            for key in MODEL_KEYS:
                model_path = SAVED_MODEL_DIR / f"{key}_model.joblib"
                metadata_path = SAVED_MODEL_DIR / f"{key}_metadata.json"
                metrics_path = SAVED_MODEL_DIR / f"{key}_metrics.json"
                try:
                    if not model_path.exists():
                        raise FileNotFoundError(f"missing {model_path.name}")
                    self.models[key] = joblib.load(model_path)
                    encoder_path = SAVED_MODEL_DIR / f"{key}_label_encoder.joblib"
                    if encoder_path.exists():
                        self.encoders[key] = joblib.load(encoder_path)
                    if metadata_path.exists():
                        self.metadata[key] = _read_json(metadata_path)
                    if metrics_path.exists():
                        self.metrics[key] = _read_json(metrics_path)
                    logger.info("Loaded %s model (%s)", key, self.metadata.get(key, {}).get("algorithm", "unknown"))
                except Exception as exc:  # pragma: no cover - depends on local artifacts
                    self.errors[key] = str(exc)
                    logger.exception("Could not load %s model", key)
            self.loaded = True
            logger.info("Model registry ready: %d/%d loaded", len(self.models), len(MODEL_KEYS))

    def get_model(self, key: str) -> Any:
        if key not in self.models:
            detail = self.errors.get(key, "model artifacts are not available")
            raise ModelUnavailable(f"{key} model is unavailable: {detail}")
        return self.models[key]

    def get_encoder(self, key: str) -> Any:
        if key not in self.encoders:
            raise ModelUnavailable(f"{key} label encoder is unavailable")
        return self.encoders[key]

    def get_metadata(self, key: str) -> dict[str, Any]:
        if key not in self.metadata:
            raise ModelUnavailable(f"{key} metadata is unavailable")
        return self.metadata[key]

    def get_metrics(self, key: str) -> dict[str, Any]:
        if key not in self.metrics:
            raise ModelUnavailable(f"{key} metrics are unavailable")
        return self.metrics[key]

    def get_explainer(self, key: str):
        with self._lock:
            if key not in self.explainers:
                from ml.inference.explain import make_explainer

                self.explainers[key] = make_explainer(self.get_model(key))
            return self.explainers[key]

    def status(self) -> dict[str, Any]:
        models = {}
        for key in MODEL_KEYS:
            metadata = self.metadata.get(key, {})
            metrics = self.metrics.get(key, {})
            models[key] = {
                "loaded": key in self.models,
                "display_name": metadata.get("display_name", key.title()),
                "algorithm": metadata.get("algorithm"),
                "version": metadata.get("version"),
                "trained_at": metadata.get("trained_at"),
                "task": "regression" if key == "yield" else "classification",
                "metrics": metrics.get("test", {}),
                "validation": metrics.get("validation", {}),
                "classes": metadata.get("classes"),
                "features": metadata.get("features"),
                "limitations": metadata.get("limitations", []),
                "error": self.errors.get(key),
            }
        return {
            "loaded": self.loaded,
            "models_loaded": len(self.models),
            "models_expected": len(MODEL_KEYS),
            "errors": self.errors,
            "models": models,
            "generated_at": self.index.get("generated_at"),
        }

    def all_metrics(self) -> dict[str, Any]:
        return {
            "generated_at": self.index.get("generated_at"),
            "selection_policy": self.index.get("selection_policy"),
            "models": self.metrics,
            "plots": self.index.get("plots", []),
            "datasets": self.index.get("datasets", {}),
        }

    def plots(self) -> list[dict[str, Any]]:
        return list(self.index.get("plots", []))

    def plot_path(self, filename: str) -> Path | None:
        if Path(filename).name != filename or not filename.lower().endswith(".png"):
            return None
        path = PLOT_DIR / filename
        if not path.exists():
            return None
        return path


registry = ModelRegistry()
