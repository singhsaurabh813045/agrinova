"""Crop-recommendation data loading and feature engineering.

The raw dataset is the public Kaggle crop-recommendation table. All engineered
columns are deterministic functions of the seven raw soil/climate columns; none
of them use the crop label.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

from .common import DATASET_DIR, RANDOM_STATE

RAW_FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
ENGINEERED_FEATURES = [
    "nutrient_total",
    "n_share",
    "p_share",
    "k_share",
    "temp_humidity",
    "rain_per_temp",
    "ph_balance",
]
MODEL_FEATURES = RAW_FEATURES + ENGINEERED_FEATURES
TARGET = "label"

FEATURE_DISPLAY = {
    "N": "Soil nitrogen",
    "P": "Soil phosphorus",
    "K": "Soil potassium",
    "temperature": "Temperature",
    "humidity": "Humidity",
    "ph": "Soil pH",
    "rainfall": "Rainfall",
    "nutrient_total": "Total N + P + K",
    "n_share": "Nitrogen share of NPK",
    "p_share": "Phosphorus share of NPK",
    "k_share": "Potassium share of NPK",
    "temp_humidity": "Warm-humid index",
    "rain_per_temp": "Rainfall-to-temperature balance",
    "ph_balance": "Distance from neutral pH",
}

FEATURE_UNITS = {
    "N": "kg/ha",
    "P": "kg/ha",
    "K": "kg/ha",
    "temperature": "°C",
    "humidity": "%",
    "ph": "",
    "rainfall": "mm",
    "nutrient_total": "kg/ha",
    "n_share": "share",
    "p_share": "share",
    "k_share": "share",
    "temp_humidity": "index",
    "rain_per_temp": "mm/°C",
    "ph_balance": "pH units",
}

DATASET_FILE = "crop_recommendation.csv"


def dataset_path() -> Path:
    return DATASET_DIR / DATASET_FILE


def load_crop_data() -> pd.DataFrame:
    path = dataset_path()
    if not path.exists():
        raise FileNotFoundError(f"Crop dataset not found at {path}")
    frame = pd.read_csv(path)
    required = set(RAW_FEATURES + [TARGET])
    missing = required.difference(frame.columns)
    if missing:
        raise ValueError(f"Crop dataset is missing columns: {sorted(missing)}")
    frame = frame[RAW_FEATURES + [TARGET]].copy()
    frame = frame.dropna().drop_duplicates().reset_index(drop=True)
    if frame.empty:
        raise ValueError("Crop dataset is empty after cleaning")
    if frame[TARGET].nunique() < 2:
        raise ValueError("Crop dataset needs at least two classes")
    return frame


def add_crop_features(frame: pd.DataFrame) -> pd.DataFrame:
    out = frame.copy()
    total = out["N"] + out["P"] + out["K"]
    safe_total = total.replace(0, np.nan)
    out["nutrient_total"] = total
    out["n_share"] = (out["N"] / safe_total).fillna(0.0)
    out["p_share"] = (out["P"] / safe_total).fillna(0.0)
    out["k_share"] = (out["K"] / safe_total).fillna(0.0)
    out["temp_humidity"] = out["temperature"] * out["humidity"] / 100.0
    out["rain_per_temp"] = out["rainfall"] / (out["temperature"].abs() + 1.0)
    out["ph_balance"] = (out["ph"] - 6.5).abs()
    return out


def make_crop_frame() -> tuple[pd.DataFrame, pd.Series, pd.DataFrame]:
    raw = load_crop_data()
    engineered = add_crop_features(raw)
    X = engineered[MODEL_FEATURES].astype(float)
    y = engineered[TARGET].astype(str)
    return X, y, raw


def stratified_three_way_split(
    X: pd.DataFrame,
    y: pd.Series,
    *,
    test_size: float = 0.15,
    validation_size: float = 0.15,
    random_state: int = RANDOM_STATE,
):
    from sklearn.model_selection import train_test_split

    X_train_val, X_test, y_train_val, y_test = train_test_split(
        X,
        y,
        test_size=test_size,
        stratify=y,
        random_state=random_state,
    )
    relative_validation = validation_size / (1.0 - test_size)
    X_train, X_val, y_train, y_val = train_test_split(
        X_train_val,
        y_train_val,
        test_size=relative_validation,
        stratify=y_train_val,
        random_state=random_state,
    )
    return X_train, X_val, X_test, y_train, y_val, y_test


def pretty_feature(name: str) -> str:
    return FEATURE_DISPLAY.get(name, name.replace("_", " ").title())


def human_input_value(feature: str, value: float) -> str:
    unit = FEATURE_UNITS.get(feature, "")
    if feature in {"n_share", "p_share", "k_share"}:
        return f"{value * 100:.1f}%"
    if feature in {"ph", "ph_balance"}:
        return f"{value:.2f}"
    if unit:
        return f"{value:.1f} {unit}"
    return f"{value:.2f}"
