"""Run all AgriNova training pipelines and publish the aggregate artifacts.

Usage:
    python -m ml.training.train_all

The four pipelines are deterministic given the committed datasets and
``RANDOM_STATE=42``. Metrics in the generated JSON/Markdown come from the runs;
they are not typed by hand.
"""

from __future__ import annotations

import logging
import subprocess
import sys

from ml.preprocessing.common import ROOT

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
logger = logging.getLogger(__name__)

MODULES = [
    "ml.training.train_crop",
    "ml.training.train_yield_model",
    "ml.training.train_fertilizer",
    "ml.training.train_irrigation",
]


def run_module(module: str) -> None:
    logger.info("Running %s", module)
    subprocess.run([sys.executable, "-m", module], cwd=ROOT, check=True)


def main() -> None:
    for module in MODULES:
        run_module(module)
    logger.info("Publishing aggregate indexes")
    subprocess.run([sys.executable, "-m", "ml.training.publish_artifacts"], cwd=ROOT, check=True)


if __name__ == "__main__":
    main()
