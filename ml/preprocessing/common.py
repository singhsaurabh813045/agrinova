"""Shared paths, reproducibility helpers and metadata utilities for the ML pipeline."""

from __future__ import annotations

import ctypes
import hashlib
import json
import os
import platform
import random
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
ML_DIR = ROOT / "ml"
DATASET_DIR = ML_DIR / "datasets"
SAVED_MODEL_DIR = ML_DIR / "saved_models"
EVAL_DIR = ML_DIR / "evaluation"
PLOT_DIR = EVAL_DIR / "plots"
REPORT_DIR = EVAL_DIR / "reports"

RANDOM_STATE = 42


def ensure_native_libs() -> None:
    """Preload the vendored macOS OpenMP runtime used by XGBoost.

    XGBoost's macOS wheel links against ``@rpath/libomp.dylib``. Many Macs do
    not have Homebrew's libomp installed. Preloading a local copy with
    ``RTLD_GLOBAL`` makes the import work without modifying the system. This is
    a no-op on other platforms and when a system libomp is already available.
    """
    if sys.platform != "darwin":
        return
    if getattr(ensure_native_libs, "_loaded", False):
        return
    candidates = [
        ROOT / "ml" / "vendor" / "libomp.dylib",
        Path("/opt/homebrew/opt/libomp/lib/libomp.dylib"),
        Path("/usr/local/opt/libomp/lib/libomp.dylib"),
    ]
    for candidate in candidates:
        if candidate.exists():
            try:
                ctypes.CDLL(str(candidate), mode=ctypes.RTLD_GLOBAL)
                ensure_native_libs._loaded = True
                return
            except OSError:
                continue


def ensure_directories() -> None:
    for directory in (SAVED_MODEL_DIR, EVAL_DIR, PLOT_DIR, REPORT_DIR):
        directory.mkdir(parents=True, exist_ok=True)


def set_seed(seed: int = RANDOM_STATE) -> None:
    random.seed(seed)
    np.random.seed(seed)
    os.environ.setdefault("PYTHONHASHSEED", str(seed))


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def read_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def git_revision() -> str | None:
    try:
        return (
            subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True)
            .strip()
        )
    except (OSError, subprocess.CalledProcessError):
        return None


def environment_manifest() -> dict[str, Any]:
    ensure_native_libs()
    import joblib
    import numpy
    import pandas
    import scipy
    import sklearn
    import xgboost

    return {
        "python": sys.version.split()[0],
        "platform": platform.platform(),
        "machine": platform.machine(),
        "numpy": numpy.__version__,
        "pandas": pandas.__version__,
        "scipy": scipy.__version__,
        "scikit_learn": sklearn.__version__,
        "xgboost": xgboost.__version__,
        "joblib": joblib.__version__,
        "git_revision": git_revision(),
    }


def dataset_record(filename: str, source: str, licence: str, target: str) -> dict[str, Any]:
    path = DATASET_DIR / filename
    return {
        "file": filename,
        "path": f"ml/datasets/{filename}",
        "sha256": sha256_file(path),
        "bytes": path.stat().st_size,
        "source": source,
        "licence": licence,
        "target": target,
    }


def save_artifact(path: Path, obj: Any) -> None:
    import joblib

    path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(obj, path, compress=3)
