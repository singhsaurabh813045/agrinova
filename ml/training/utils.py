"""Shared training, evaluation and artifact helpers."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
)

from ml.preprocessing.common import (
    PLOT_DIR,
    REPORT_DIR,
    SAVED_MODEL_DIR,
    ensure_directories,
    save_artifact,
    write_json,
)

sns.set_theme(style="whitegrid", context="notebook")
PALETTE = ["#22633b", "#84cc16", "#f59e0b", "#0ea5e9", "#a855f7", "#ef4444"]


def classifier_metrics(y_true, y_pred, labels: list[str]) -> dict[str, Any]:
    return {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "macro_f1": float(f1_score(y_true, y_pred, average="macro", zero_division=0)),
        "weighted_f1": float(f1_score(y_true, y_pred, average="weighted", zero_division=0)),
        "classification_report": classification_report(
            y_true,
            y_pred,
            labels=labels,
            output_dict=True,
            zero_division=0,
        ),
        "n": int(len(y_true)),
    }


def regression_metrics(y_true, y_pred) -> dict[str, float]:
    from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

    y_true = np.asarray(y_true, dtype=float)
    y_pred = np.asarray(y_pred, dtype=float)
    return {
        "mae": float(mean_absolute_error(y_true, y_pred)),
        "rmse": float(np.sqrt(mean_squared_error(y_true, y_pred))),
        "r2": float(r2_score(y_true, y_pred)),
        "n": int(len(y_true)),
    }


def save_confusion_matrix(
    y_true,
    y_pred,
    labels: list[str],
    filename: str,
    title: str,
) -> list[list[int]]:
    ensure_directories()
    matrix = confusion_matrix(y_true, y_pred, labels=labels)
    fig, ax = plt.subplots(figsize=(max(7, len(labels) * 0.55), max(6, len(labels) * 0.48)))
    sns.heatmap(
        matrix,
        annot=len(labels) <= 12,
        fmt="d",
        cmap="Greens",
        xticklabels=labels,
        yticklabels=labels,
        ax=ax,
        cbar=False,
    )
    ax.set_xlabel("Predicted")
    ax.set_ylabel("Actual")
    ax.set_title(title)
    plt.xticks(rotation=45, ha="right", fontsize=8)
    plt.yticks(rotation=0, fontsize=8)
    fig.tight_layout()
    fig.savefig(PLOT_DIR / filename, dpi=150)
    plt.close(fig)
    return matrix.tolist()


def save_model_comparison(
    rows: list[dict[str, Any]],
    metric: str,
    filename: str,
    title: str,
) -> None:
    ensure_directories()
    frame = pd.DataFrame(rows)[["name", metric]].sort_values(metric, ascending=False)
    fig, ax = plt.subplots(figsize=(8, 4.2))
    bars = ax.bar(frame["name"], frame[metric], color=PALETTE[: len(frame)])
    ax.set_ylim(0, max(1.0, float(frame[metric].max()) * 1.15))
    ax.set_ylabel(metric.replace("_", " ").title())
    ax.set_title(title)
    ax.tick_params(axis="x", rotation=15)
    for bar, value in zip(bars, frame[metric]):
        ax.text(bar.get_x() + bar.get_width() / 2, value, f"{value:.3f}", ha="center", va="bottom", fontsize=8)
    fig.tight_layout()
    fig.savefig(PLOT_DIR / filename, dpi=150)
    plt.close(fig)


def save_regression_plot(
    y_true,
    y_pred,
    filename: str,
    title: str,
    *,
    clip: tuple[float, float] | None = None,
) -> None:
    ensure_directories()
    y_true = np.asarray(y_true, dtype=float)
    y_pred = np.asarray(y_pred, dtype=float)
    if clip:
        low, high = clip
        y_true = np.clip(y_true, low, high)
        y_pred = np.clip(y_pred, low, high)
    fig, ax = plt.subplots(figsize=(6.4, 5.4))
    ax.scatter(y_true, y_pred, s=16, alpha=0.45, color="#22633b", edgecolors="none")
    upper = max(float(y_true.max()), float(y_pred.max()))
    ax.plot([0, upper], [0, upper], linestyle="--", color="#f59e0b", linewidth=1.4, label="Perfect prediction")
    ax.set_xlabel("Actual yield (t/ha)")
    ax.set_ylabel("Predicted yield (t/ha)")
    ax.set_title(title)
    ax.legend(loc="upper left")
    fig.tight_layout()
    fig.savefig(PLOT_DIR / filename, dpi=150)
    plt.close(fig)


def save_feature_importance(
    names: list[str],
    values: np.ndarray,
    filename: str,
    title: str,
    *,
    top_n: int = 15,
) -> list[dict[str, Any]]:
    ensure_directories()
    order = np.argsort(values)[::-1][:top_n]
    rows = [{"feature": names[i], "importance": float(values[i])} for i in order]
    fig, ax = plt.subplots(figsize=(8, max(4, len(order) * 0.34)))
    ax.barh([names[i] for i in order][::-1], [values[i] for i in order][::-1], color="#22633b")
    ax.set_xlabel("Importance")
    ax.set_title(title)
    fig.tight_layout()
    fig.savefig(PLOT_DIR / filename, dpi=150)
    plt.close(fig)
    return rows


def save_model_bundle(
    model_key: str,
    pipeline,
    label_encoder,
    metadata: dict[str, Any],
    metrics: dict[str, Any],
) -> None:
    ensure_directories()
    save_artifact(SAVED_MODEL_DIR / f"{model_key}_model.joblib", pipeline)
    if label_encoder is not None:
        save_artifact(SAVED_MODEL_DIR / f"{model_key}_label_encoder.joblib", label_encoder)
    write_json(SAVED_MODEL_DIR / f"{model_key}_metadata.json", metadata)
    write_json(SAVED_MODEL_DIR / f"{model_key}_metrics.json", metrics)


def write_training_report(model_key: str, title: str, metadata: dict[str, Any], metrics: dict[str, Any]) -> None:
    ensure_directories()
    report = {
        "title": title,
        "model": metadata,
        "metrics": metrics,
    }
    write_json(REPORT_DIR / f"{model_key}_report.json", report)


def load_metrics(model_key: str) -> dict[str, Any] | None:
    path = SAVED_MODEL_DIR / f"{model_key}_metrics.json"
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))
