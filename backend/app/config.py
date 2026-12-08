"""Application configuration and filesystem paths."""

from __future__ import annotations

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ML_DIR = ROOT / "ml"
SAVED_MODEL_DIR = ML_DIR / "saved_models"
PLOT_DIR = ML_DIR / "evaluation" / "plots"
DIST_DIR = ROOT / "dist"

APP_NAME = "AgriNova ML API"
APP_VERSION = "2.0.0"

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "AGRINOVA_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]

MODEL_KEYS = ("crop", "yield", "fertilizer", "irrigation")
