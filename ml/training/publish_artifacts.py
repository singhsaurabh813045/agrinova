"""Aggregate trained-model metadata into API-friendly indexes and a comparison report."""

from __future__ import annotations

import json
from pathlib import Path

from ml.preprocessing.common import (
    PLOT_DIR,
    REPORT_DIR,
    SAVED_MODEL_DIR,
    environment_manifest,
    utc_now,
    write_json,
)

MODEL_KEYS = ["crop", "yield", "fertilizer", "irrigation"]
PLOT_ORDER = [
    "crop_model_comparison.png",
    "crop_confusion_matrix.png",
    "crop_shap_importance.png",
    "yield_model_comparison.png",
    "yield_predicted_vs_actual.png",
    "yield_shap_importance.png",
    "fertilizer_model_comparison.png",
    "fertilizer_confusion_matrix.png",
    "fertilizer_feature_importance.png",
    "irrigation_model_comparison.png",
    "irrigation_confusion_matrix.png",
    "irrigation_feature_importance.png",
]
PLOT_TITLES = {
    "crop_model_comparison.png": "Crop model comparison (validation macro-F1)",
    "crop_confusion_matrix.png": "Crop test confusion matrix",
    "crop_shap_importance.png": "Crop SHAP feature importance",
    "yield_model_comparison.png": "Yield model comparison (validation RMSE)",
    "yield_predicted_vs_actual.png": "Yield predicted vs actual (2019 holdout)",
    "yield_shap_importance.png": "Yield SHAP feature importance",
    "fertilizer_model_comparison.png": "Fertilizer model comparison (validation macro-F1)",
    "fertilizer_confusion_matrix.png": "Fertilizer test confusion matrix",
    "fertilizer_feature_importance.png": "Fertilizer feature importance",
    "irrigation_model_comparison.png": "Irrigation model comparison (validation macro-F1)",
    "irrigation_confusion_matrix.png": "Irrigation test confusion matrix",
    "irrigation_feature_importance.png": "Irrigation feature importance",
}


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def summarise(key: str, metadata: dict, metrics: dict) -> dict:
    if key == "yield":
        test = metrics.get("test", {})
        validation = metrics.get("validation", {})
        summary = {
            "task": "regression",
            "test_mae": test.get("mae"),
            "test_rmse": test.get("rmse"),
            "test_r2": test.get("r2"),
            "validation_mae": validation.get("mae"),
            "validation_rmse": validation.get("rmse"),
            "validation_r2": validation.get("r2"),
            "n_test": test.get("n"),
        }
    else:
        test = metrics.get("test", {})
        validation = metrics.get("validation", {})
        summary = {
            "task": "classification",
            "test_accuracy": test.get("accuracy"),
            "test_macro_f1": test.get("macro_f1"),
            "test_weighted_f1": test.get("weighted_f1"),
            "validation_accuracy": validation.get("accuracy"),
            "validation_macro_f1": validation.get("macro_f1"),
            "n_test": test.get("n"),
        }
    return {
        "model_key": key,
        "display_name": metadata.get("display_name"),
        "algorithm": metadata.get("algorithm"),
        "version": metadata.get("version"),
        "trained_at": metadata.get("trained_at"),
        "task": summary.pop("task"),
        "metrics": summary,
        "dataset": metadata.get("dataset"),
        "classes": metadata.get("classes"),
        "features": metadata.get("features"),
        "limitations": metadata.get("limitations", []),
    }


def build_markdown(index: dict) -> str:
    lines = [
        "# AgriNova model comparison",
        "",
        f"Generated from the actual training runs on {index['generated_at']}.",
        "",
        "| Model | Algorithm | Selected by | Test metric | Test value |",
        "| --- | --- | --- | --- | ---: |",
    ]
    for key in MODEL_KEYS:
        row = index["models"][key]
        metrics = row["metrics"]
        if key == "yield":
            metric_name = "R²"
            value = metrics.get("test_r2")
        elif key == "crop":
            metric_name = "Macro-F1"
            value = metrics.get("test_macro_f1")
        else:
            metric_name = "Macro-F1"
            value = metrics.get("test_macro_f1")
        lines.append(
            f"| {row['display_name']} | `{row['algorithm']}` | validation | {metric_name} | {value:.4f} |"
        )
    lines.extend(
        [
            "",
            "## Validation and test details",
            "",
            "| Model | Validation | Test | Test n |",
            "| --- | --- | --- | ---: |",
        ]
    )
    for key in MODEL_KEYS:
        row = index["models"][key]
        metrics = row["metrics"]
        if key == "yield":
            validation = f"R² {metrics['validation_r2']:.4f}, RMSE {metrics['validation_rmse']:.3f}"
            test = f"R² {metrics['test_r2']:.4f}, RMSE {metrics['test_rmse']:.3f}, MAE {metrics['test_mae']:.3f}"
        else:
            validation = f"macro-F1 {metrics['validation_macro_f1']:.4f}, accuracy {metrics['validation_accuracy']:.4f}"
            test = f"macro-F1 {metrics['test_macro_f1']:.4f}, accuracy {metrics['test_accuracy']:.4f}"
        lines.append(f"| {row['display_name']} | {validation} | {test} | {metrics['n_test']} |")
    lines.extend(
        [
            "",
            "The crop, fertilizer and irrigation test sets are stratified 15% holdouts. "
            "The yield test set is the 2019 year after training on ≤2017 and validating on 2018. "
            "No test row was used to select hyperparameters or algorithms.",
            "",
            "## Artifacts",
            "",
        ]
    )
    for name in PLOT_ORDER:
        if (PLOT_DIR / name).exists():
            lines.append(f"- `ml/evaluation/plots/{name}` — {PLOT_TITLES.get(name, name)}")
    lines.append("")
    return "\n".join(lines)


def run() -> dict:
    models = {}
    options = {}
    datasets = {}
    for key in MODEL_KEYS:
        metadata_path = SAVED_MODEL_DIR / f"{key}_metadata.json"
        metrics_path = SAVED_MODEL_DIR / f"{key}_metrics.json"
        if not metadata_path.exists() or not metrics_path.exists():
            raise FileNotFoundError(f"Missing artifacts for {key}; run the training script first")
        metadata = read_json(metadata_path)
        metrics = read_json(metrics_path)
        models[key] = summarise(key, metadata, metrics)
        if metadata.get("options"):
            options[key] = metadata["options"]
        if metadata.get("dataset"):
            datasets[key] = metadata["dataset"]
    options["crop"] = {
        "classes": models["crop"].get("classes") or [],
    }

    plots = []
    for name in PLOT_ORDER:
        path = PLOT_DIR / name
        if path.exists():
            plots.append(
                {
                    "name": name,
                    "title": PLOT_TITLES.get(name, name),
                    "url": f"/api/models/plots/{name}",
                    "bytes": path.stat().st_size,
                }
            )

    index = {
        "generated_at": utc_now(),
        "models": models,
        "plots": plots,
        "datasets": datasets,
        "environment": environment_manifest(),
        "selection_policy": (
            "Hyperparameters are tuned on the training partition only. "
            "The validation partition selects the algorithm. "
            "The test partition is evaluated once for the selected model."
        ),
    }
    write_json(SAVED_MODEL_DIR / "model_index.json", index)
    write_json(SAVED_MODEL_DIR / "options.json", options)
    write_json(
        SAVED_MODEL_DIR / "run_manifest.json",
        {
            "generated_at": index["generated_at"],
            "datasets": datasets,
            "environment": index["environment"],
            "models": {
                key: {
                    k: models[key].get(k)
                    for k in ("algorithm", "version", "trained_at", "task", "metrics")
                }
                for key in MODEL_KEYS
            },
        },
    )
    (REPORT_DIR / "model_comparison.md").write_text(build_markdown(index), encoding="utf-8")
    print(f"Wrote {SAVED_MODEL_DIR / 'model_index.json'}")
    print(f"Wrote {SAVED_MODEL_DIR / 'options.json'}")
    print(f"Wrote {REPORT_DIR / 'model_comparison.md'}")
    return index


if __name__ == "__main__":
    run()
