"""Fertilizer-recommendation data loading and feature engineering."""

from __future__ import annotations

from pathlib import Path

import pandas as pd

from .common import DATASET_DIR

DATASET_FILE = "fertilizer_recommendation.csv"
TARGET = "Recommended_Fertilizer"

CATEGORICAL_FEATURES = [
    "Soil_Type",
    "Crop_Type",
    "Crop_Growth_Stage",
    "Season",
    "Irrigation_Type",
    "Previous_Crop",
    "Region",
]
NUMERIC_FEATURES = [
    "Soil_pH",
    "Soil_Moisture",
    "Organic_Carbon",
    "Electrical_Conductivity",
    "Nitrogen_Level",
    "Phosphorus_Level",
    "Potassium_Level",
    "Temperature",
    "Humidity",
    "Rainfall",
    "Fertilizer_Used_Last_Season",
    "Yield_Last_Season",
]
MODEL_FEATURES = CATEGORICAL_FEATURES + NUMERIC_FEATURES

FEATURE_DISPLAY = {
    "Soil_Type": "Soil type",
    "Soil_pH": "Soil pH",
    "Soil_Moisture": "Soil moisture",
    "Organic_Carbon": "Organic carbon",
    "Electrical_Conductivity": "Electrical conductivity",
    "Nitrogen_Level": "Nitrogen level",
    "Phosphorus_Level": "Phosphorus level",
    "Potassium_Level": "Potassium level",
    "Temperature": "Temperature",
    "Humidity": "Humidity",
    "Rainfall": "Rainfall",
    "Crop_Type": "Crop",
    "Crop_Growth_Stage": "Growth stage",
    "Season": "Season",
    "Irrigation_Type": "Irrigation type",
    "Previous_Crop": "Previous crop",
    "Region": "Region",
    "Fertilizer_Used_Last_Season": "Fertilizer used last season",
    "Yield_Last_Season": "Yield last season",
}

FERTILIZER_NOTES = {
    "Urea": "Nitrogen-dominant source. Split the dose and avoid surface application before heavy rain.",
    "DAP": "Provides nitrogen and phosphorus; place it near the root zone rather than broadcasting.",
    "MOP": "Potassium source (muriate of potash). Use where potassium is limiting, especially for fruit and tuber crops.",
    "NPK": "Balanced N-P-K blend. Confirm the grade and dose against the soil test rather than using a generic blend.",
    "SSP": "Single superphosphate supplies phosphorus, calcium and sulphur; useful on sulphur-deficient soils.",
    "Compost": "Organic amendment that improves structure and water retention. It is not a substitute for a deficient nutrient.",
    "Zinc Sulphate": "Zinc correction. Confirm deficiency with a soil or tissue test before application.",
}


def dataset_path() -> Path:
    return DATASET_DIR / DATASET_FILE


def load_fertilizer_data() -> pd.DataFrame:
    frame = pd.read_csv(dataset_path())
    required = set(MODEL_FEATURES + [TARGET])
    missing = required.difference(frame.columns)
    if missing:
        raise ValueError(f"Fertilizer dataset is missing columns: {sorted(missing)}")
    frame = frame[MODEL_FEATURES + [TARGET]].copy()
    for column in CATEGORICAL_FEATURES + [TARGET]:
        frame[column] = frame[column].astype(str).str.strip()
    for column in NUMERIC_FEATURES:
        frame[column] = pd.to_numeric(frame[column], errors="coerce")
    frame = frame.dropna().drop_duplicates().reset_index(drop=True)
    if frame.empty:
        raise ValueError("Fertilizer dataset is empty after cleaning")
    return frame


def make_fertilizer_frame() -> tuple[pd.DataFrame, pd.Series]:
    frame = load_fertilizer_data()
    return frame[MODEL_FEATURES].copy(), frame[TARGET].astype(str)


def build_preprocessor(*, scale_numeric: bool = False):
    from sklearn.compose import ColumnTransformer
    from sklearn.preprocessing import OneHotEncoder, StandardScaler

    numeric_transformer = StandardScaler() if scale_numeric else "passthrough"
    return ColumnTransformer(
        transformers=[
            (
                "categorical",
                OneHotEncoder(handle_unknown="ignore", sparse_output=False, min_frequency=2),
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
    for prefix, label in (
        ("Soil_Type_", "Soil type = "),
        ("Crop_Type_", "Crop = "),
        ("Crop_Growth_Stage_", "Stage = "),
        ("Season_", "Season = "),
        ("Irrigation_Type_", "Irrigation = "),
        ("Previous_Crop_", "Previous crop = "),
        ("Region_", "Region = "),
    ):
        if name.startswith(prefix):
            return label + name[len(prefix) :].replace("_", " ")
    return name.replace("_", " ").title()


def valid_fertilizer_options(frame: pd.DataFrame) -> dict[str, list[str]]:
    return {
        "soil_types": sorted(frame["Soil_Type"].unique().tolist()),
        "crops": sorted(frame["Crop_Type"].unique().tolist()),
        "growth_stages": sorted(frame["Crop_Growth_Stage"].unique().tolist()),
        "seasons": sorted(frame["Season"].unique().tolist()),
        "irrigation_types": sorted(frame["Irrigation_Type"].unique().tolist()),
        "previous_crops": sorted(frame["Previous_Crop"].unique().tolist()),
        "regions": sorted(frame["Region"].unique().tolist()),
        "fertilizers": sorted(frame[TARGET].unique().tolist()),
    }
