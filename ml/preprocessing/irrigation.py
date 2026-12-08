"""Irrigation-need data loading and feature engineering.

The public dataset appears to be simulated. We use it as a benchmark for the
modelling pipeline and label the output as a scheduling aid, not a field-tested
irrigation prescription.
"""

from __future__ import annotations

from pathlib import Path

import pandas as pd

from .common import DATASET_DIR

DATASET_FILE = "irrigation_need.csv"
TARGET = "Irrigation_Need"

CATEGORICAL_FEATURES = [
    "Soil_Type",
    "Crop_Type",
    "Crop_Growth_Stage",
    "Season",
    "Irrigation_Type",
    "Water_Source",
    "Mulching_Used",
    "Region",
]
NUMERIC_FEATURES = [
    "Soil_pH",
    "Soil_Moisture",
    "Organic_Carbon",
    "Electrical_Conductivity",
    "Temperature_C",
    "Humidity",
    "Rainfall_mm",
    "Sunlight_Hours",
    "Wind_Speed_kmh",
    "Field_Area_hectare",
    "Previous_Irrigation_mm",
]
MODEL_FEATURES = CATEGORICAL_FEATURES + NUMERIC_FEATURES

FEATURE_DISPLAY = {
    "Soil_Type": "Soil type",
    "Soil_pH": "Soil pH",
    "Soil_Moisture": "Soil moisture",
    "Organic_Carbon": "Organic carbon",
    "Electrical_Conductivity": "Electrical conductivity",
    "Temperature_C": "Temperature",
    "Humidity": "Humidity",
    "Rainfall_mm": "Rainfall",
    "Sunlight_Hours": "Sunlight hours",
    "Wind_Speed_kmh": "Wind speed",
    "Crop_Type": "Crop",
    "Crop_Growth_Stage": "Growth stage",
    "Season": "Season",
    "Irrigation_Type": "Irrigation type",
    "Water_Source": "Water source",
    "Field_Area_hectare": "Field area",
    "Mulching_Used": "Mulching",
    "Previous_Irrigation_mm": "Previous irrigation",
    "Region": "Region",
}

IRRIGATION_ACTIONS = {
    "Low": "Moisture demand is classified as low. Re-check the root zone before irrigating; avoid a fixed calendar schedule.",
    "Medium": "Moisture demand is classified as medium. Check soil moisture at root depth and plan the next irrigation around rainfall.",
    "High": "Moisture demand is classified as high. Inspect the field now and prioritise the most moisture-sensitive stage; do not irrigate blindly if the soil is already saturated.",
}


def dataset_path() -> Path:
    return DATASET_DIR / DATASET_FILE


def load_irrigation_data() -> pd.DataFrame:
    frame = pd.read_csv(dataset_path())
    required = set(MODEL_FEATURES + [TARGET])
    missing = required.difference(frame.columns)
    if missing:
        raise ValueError(f"Irrigation dataset is missing columns: {sorted(missing)}")
    frame = frame[MODEL_FEATURES + [TARGET]].copy()
    for column in CATEGORICAL_FEATURES + [TARGET]:
        frame[column] = frame[column].astype(str).str.strip()
    for column in NUMERIC_FEATURES:
        frame[column] = pd.to_numeric(frame[column], errors="coerce")
    frame = frame.dropna().drop_duplicates().reset_index(drop=True)
    if frame.empty:
        raise ValueError("Irrigation dataset is empty after cleaning")
    return frame


def make_irrigation_frame() -> tuple[pd.DataFrame, pd.Series]:
    frame = load_irrigation_data()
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
        ("Water_Source_", "Water source = "),
        ("Mulching_Used_", "Mulching = "),
        ("Region_", "Region = "),
    ):
        if name.startswith(prefix):
            return label + name[len(prefix) :].replace("_", " ")
    return name.replace("_", " ").title()


def valid_irrigation_options(frame: pd.DataFrame) -> dict[str, list[str]]:
    return {
        "soil_types": sorted(frame["Soil_Type"].unique().tolist()),
        "crops": sorted(frame["Crop_Type"].unique().tolist()),
        "growth_stages": sorted(frame["Crop_Growth_Stage"].unique().tolist()),
        "seasons": sorted(frame["Season"].unique().tolist()),
        "irrigation_types": sorted(frame["Irrigation_Type"].unique().tolist()),
        "water_sources": sorted(frame["Water_Source"].unique().tolist()),
        "mulching_options": sorted(frame["Mulching_Used"].unique().tolist()),
        "regions": sorted(frame["Region"].unique().tolist()),
        "irrigation_classes": sorted(frame[TARGET].unique().tolist()),
    }
