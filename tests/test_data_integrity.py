"""Dataset integrity, cleaning and split-boundary tests."""

from __future__ import annotations

import json

import pandas as pd

from ml.preprocessing.common import SAVED_MODEL_DIR, sha256_file
from ml.preprocessing.crop import DATASET_FILE as CROP_FILE
from ml.preprocessing.crop import load_crop_data
from ml.preprocessing.fertilizer import DATASET_FILE as FERTILIZER_FILE
from ml.preprocessing.fertilizer import load_fertilizer_data
from ml.preprocessing.irrigation import DATASET_FILE as IRRIGATION_FILE
from ml.preprocessing.irrigation import load_irrigation_data
from ml.preprocessing.yield_data import DATASET_FILE as YIELD_FILE
from ml.preprocessing.yield_data import load_yield_data, make_yield_frame, temporal_split


def metadata(key: str) -> dict:
    return json.loads((SAVED_MODEL_DIR / f"{key}_metadata.json").read_text(encoding="utf-8"))


def test_dataset_hashes_match_training_metadata():
    for key in ("crop", "yield", "fertilizer", "irrigation"):
        record = metadata(key)["dataset"]
        path = metadata(key)["dataset"]["path"]
        assert sha256_file(SAVED_MODEL_DIR.parent.parent / path) == record["sha256"]


def test_crop_dataset_shape_and_classes():
    frame = load_crop_data()
    assert len(frame) == 2200
    assert frame["label"].nunique() == 22
    assert not frame.isna().any().any()
    assert frame["label"].value_counts().min() == 100


def test_yield_cleaning_and_chronological_split_do_not_overlap():
    cleaned, report = load_yield_data()
    assert len(cleaned) == 17986
    assert report["cleaned_rows"] == len(cleaned)
    assert report["dropped_2020_incomplete"] > 0
    _, _, engineered = make_yield_frame(cleaned)
    train, validation, test = temporal_split(engineered)
    assert train["Crop_Year"].max() <= 2017
    assert validation["Crop_Year"].unique().tolist() == [2018]
    assert test["Crop_Year"].unique().tolist() == [2019]
    assert set(train.index).isdisjoint(validation.index)
    assert set(train.index).isdisjoint(test.index)
    assert set(validation.index).isdisjoint(test.index)
    assert (train["Yield"] > 0).all()
    assert (train["Area"] > 0).all()


def test_fertilizer_and_irrigation_rows_are_clean():
    fertilizer = load_fertilizer_data()
    irrigation = load_irrigation_data()
    assert len(fertilizer) == 10000
    assert len(irrigation) == 10000
    assert fertilizer["Recommended_Fertilizer"].nunique() == 7
    assert set(irrigation["Irrigation_Need"]) == {"Low", "Medium", "High"}
    assert not fertilizer.isna().any().any()
    assert not irrigation.isna().any().any()


def test_saved_metadata_hashes_match_files():
    for key in ("crop", "yield", "fertilizer", "irrigation"):
        record = metadata(key)["dataset"]
        actual = sha256_file(SAVED_MODEL_DIR.parent.parent / record["path"])
        assert actual == record["sha256"], key


def test_raw_files_exist_and_targets_are_present():
    checks = [
        (CROP_FILE, "label"),
        (YIELD_FILE, "Yield"),
        (FERTILIZER_FILE, "Recommended_Fertilizer"),
        (IRRIGATION_FILE, "Irrigation_Need"),
    ]
    for filename, target in checks:
        path = SAVED_MODEL_DIR.parent / "datasets" / filename
        assert path.exists()
        assert target in pd.read_csv(path, nrows=1).columns
