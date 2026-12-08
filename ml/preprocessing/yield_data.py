"""Yield-prediction data cleaning and feature engineering.

The public dataset is state-aggregated (crop, year, season, state, area,
production, rainfall, fertilizer, pesticide). We deliberately keep the split
chronological and exclude 2020 because only 37 cleaned rows remain for that
year. The target is the dataset-reported yield, after removing impossible
values and aggregate crop categories.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

from .common import DATASET_DIR

DATASET_FILE = "crop_yield_india.csv"
TARGET = "Yield"
RAW_NUMERIC = [
    "Crop_Year",
    "Area",
    "Production",
    "Annual_Rainfall",
    "Fertilizer",
    "Pesticide",
]
CATEGORICAL_FEATURES = ["Crop", "State", "Season"]
NUMERIC_FEATURES = [
    "Crop_Year",
    "Annual_Rainfall",
    "log_area",
    "log_fertilizer",
    "log_pesticide",
    "fertilizer_per_ha",
    "pesticide_per_ha",
]
MODEL_FEATURES = CATEGORICAL_FEATURES + NUMERIC_FEATURES

AGGREGATE_CROPS = {
    "Oilseeds total",
    "Other Cereals",
    "Other Kharif pulses",
    "Other Rabi pulses",
    "Other Summer Pulses",
    "Small millets",
    "other oilseeds",
}
MIN_CROP_ROWS = 100
MAX_PLAUSIBLE_YIELD = 150.0  # t/ha; removes unit-mismatch outliers (e.g. coconut counts)
MIN_PLAUSIBLE_YIELD = 0.01

FEATURE_DISPLAY = {
    "Crop": "Crop",
    "State": "State",
    "Season": "Season",
    "Crop_Year": "Crop year",
    "Annual_Rainfall": "Annual rainfall",
    "log_area": "Area (log hectares)",
    "log_fertilizer": "Fertilizer used (log)",
    "log_pesticide": "Pesticide used (log)",
    "fertilizer_per_ha": "Fertilizer per hectare",
    "pesticide_per_ha": "Pesticide per hectare",
}


def dataset_path() -> Path:
    return DATASET_DIR / DATASET_FILE


def load_yield_data() -> tuple[pd.DataFrame, dict]:
    raw = pd.read_csv(dataset_path())
    required = set(CATEGORICAL_FEATURES + RAW_NUMERIC + [TARGET])
    missing = required.difference(raw.columns)
    if missing:
        raise ValueError(f"Yield dataset is missing columns: {sorted(missing)}")

    original_rows = len(raw)
    frame = raw.copy()
    for column in CATEGORICAL_FEATURES:
        frame[column] = frame[column].astype(str).str.strip()
    for column in RAW_NUMERIC + [TARGET]:
        frame[column] = pd.to_numeric(frame[column], errors="coerce")
    frame = frame.dropna(subset=CATEGORICAL_FEATURES + RAW_NUMERIC + [TARGET])
    frame = frame.drop_duplicates()

    dropped_zero = len(frame)
    frame = frame[(frame["Area"] > 0) & (frame["Production"] > 0)]
    dropped_zero -= len(frame)

    dropped_yield = len(frame)
    frame = frame[
        (frame[TARGET] >= MIN_PLAUSIBLE_YIELD)
        & (frame[TARGET] <= MAX_PLAUSIBLE_YIELD)
    ]
    dropped_yield -= len(frame)

    dropped_aggregate = len(frame)
    frame = frame[~frame["Crop"].isin(AGGREGATE_CROPS)]
    dropped_aggregate -= len(frame)

    counts = frame["Crop"].value_counts()
    keep_crops = set(counts[counts >= MIN_CROP_ROWS].index)
    dropped_rare = len(frame)
    frame = frame[frame["Crop"].isin(keep_crops)]
    dropped_rare -= len(frame)

    dropped_2020 = len(frame)
    frame = frame[frame["Crop_Year"] <= 2019]
    dropped_2020 -= len(frame)

    frame = frame.reset_index(drop=True)
    if frame.empty:
        raise ValueError("Yield dataset is empty after cleaning")
    report = {
        "original_rows": original_rows,
        "cleaned_rows": len(frame),
        "dropped_zero_area_or_production": int(dropped_zero),
        "dropped_implausible_yield": int(dropped_yield),
        "dropped_aggregate_categories": int(dropped_aggregate),
        "dropped_rare_crops": int(dropped_rare),
        "dropped_2020_incomplete": int(dropped_2020),
        "max_plausible_yield_t_per_ha": MAX_PLAUSIBLE_YIELD,
        "min_crop_rows": MIN_CROP_ROWS,
        "crops": sorted(frame["Crop"].unique().tolist()),
        "states": sorted(frame["State"].unique().tolist()),
        "seasons": sorted(frame["Season"].unique().tolist()),
        "years": [int(frame["Crop_Year"].min()), int(frame["Crop_Year"].max())],
    }
    return frame, report


def add_yield_features(frame: pd.DataFrame) -> pd.DataFrame:
    out = frame.copy()
    out["log_area"] = np.log1p(out["Area"].clip(lower=0))
    out["log_fertilizer"] = np.log1p(out["Fertilizer"].clip(lower=0))
    out["log_pesticide"] = np.log1p(out["Pesticide"].clip(lower=0))
    out["fertilizer_per_ha"] = out["Fertilizer"].clip(lower=0) / out["Area"].clip(lower=1)
    out["pesticide_per_ha"] = out["Pesticide"].clip(lower=0) / out["Area"].clip(lower=1)
    return out


def make_yield_frame(frame: pd.DataFrame) -> tuple[pd.DataFrame, pd.Series, pd.Series]:
    engineered = add_yield_features(frame)
    X = engineered[MODEL_FEATURES].copy()
    y = engineered[TARGET].astype(float)
    return X, y, engineered


def temporal_split(engineered: pd.DataFrame):
    train = engineered[engineered["Crop_Year"] <= 2017]
    validation = engineered[engineered["Crop_Year"] == 2018]
    test = engineered[engineered["Crop_Year"] == 2019]
    if min(len(train), len(validation), len(test)) == 0:
        raise ValueError("Temporal split produced an empty partition")
    return train, validation, test


def build_preprocessor(*, scale_numeric: bool = False):
    from sklearn.compose import ColumnTransformer
    from sklearn.preprocessing import OneHotEncoder, StandardScaler

    numeric_transformer = StandardScaler() if scale_numeric else "passthrough"
    return ColumnTransformer(
        transformers=[
            (
                "categorical",
                OneHotEncoder(handle_unknown="ignore", sparse_output=False, min_frequency=5),
                CATEGORICAL_FEATURES,
            ),
            ("numeric", numeric_transformer, NUMERIC_FEATURES),
        ],
        remainder="drop",
        verbose_feature_names_out=False,
    )


def pretty_transformed_feature(name: str) -> str:
    if name in FEATURE_DISPLAY:
        return FEATURE_DISPLAY[name]
    for prefix, label in (("Crop_", "Crop = "), ("State_", "State = "), ("Season_", "Season = ")):
        if name.startswith(prefix):
            return label + name[len(prefix) :].replace("_", " ")
    return name.replace("_", " ").title()


def valid_yield_options(frame: pd.DataFrame) -> dict[str, list]:
    return {
        "crops": sorted(frame["Crop"].unique().tolist()),
        "states": sorted(frame["State"].unique().tolist()),
        "seasons": sorted(frame["Season"].unique().tolist()),
        "years": [int(frame["Crop_Year"].min()), int(frame["Crop_Year"].max())],
    }
