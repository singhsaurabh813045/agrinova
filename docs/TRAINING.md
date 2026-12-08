# Training guide

AgriNova trains four independent models from four public CSVs. Training is CPU-only, deterministic
and separated from inference. The React frontend never trains or scores anything.

## 1. Environment

Verified on macOS (Apple Silicon, 16 GB) with Python 3.13.14. Python 3.11+ should work.

```bash
cd agrinova
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
```

Node is only needed to build the frontend:

```bash
npm install
```

### XGBoost and libomp on macOS

XGBoost needs OpenMP. The repository vendors a prebuilt `libomp.dylib` at
`ml/vendor/libomp.dylib` under the LLVM Apache-2.0 licence. Every training script calls
`ensure_native_libs()` before importing XGBoost, which preloads the library with
`ctypes.RTLD_GLOBAL`.

If your environment still cannot find OpenMP, install it with Homebrew or run with:

```bash
DYLD_LIBRARY_PATH="$PWD/ml/vendor" .venv/bin/python -m ml.training.train_all
```

On Linux, install the system OpenMP runtime (`libgomp1` on Debian/Ubuntu) or use a manylinux
XGBoost wheel.

## 2. Data files

| File | Rows | Source and licence |
| --- | ---: | --- |
| `ml/datasets/crop_recommendation.csv` | 2,200 | Kaggle `atharvaingle/crop-recommendation-dataset`, Apache-2.0 |
| `ml/datasets/crop_yield_india.csv` | 19,689 raw | Kaggle `akshatgupta7/crop-yield-in-indian-states-dataset`, CC BY-SA 4.0 |
| `ml/datasets/fertilizer_recommendation.csv` | 10,000 | Kaggle `miadul/fertilizer-recommendation-dataset`, MIT |
| `ml/datasets/irrigation_need.csv` | 10,000 | Kaggle `gauravduttaiiitb/irrigation-water-requirement`, CC0 |

Full provenance, cleaning rules and the exact SHA-256 of each file are in
[`DATASETS.md`](DATASETS.md). Verify the committed files with:

```bash
shasum -a 256 ml/datasets/*.csv
.venv/bin/python -m pytest tests/test_data_integrity.py -q
```

## 3. Run everything

```bash
npm run train
# equivalent:
.venv/bin/python -m ml.training.train_all
```

`train_all.py` runs the four pipelines in this order: crop → yield → fertilizer → irrigation. It
then publishes the shared artifacts. A full run took roughly 15 minutes on the reference machine;
most of the time is grid search and SHAP.

Individual models:

```bash
.venv/bin/python -m ml.training.train_crop
.venv/bin/python -m ml.training.train_yield_model
.venv/bin/python -m ml.training.train_fertilizer
.venv/bin/python -m ml.training.train_irrigation
```

Useful flags:

```bash
.venv/bin/python -m ml.training.train_crop --help
```

## 4. Splits and selection

### Crop recommendation

- 70 / 15 / 15 stratified split: 1,540 / 330 / 330 rows.
- 5-fold stratified cross-validation on the training partition.
- Grid search on training folds only.
- Validation macro-F1 selects among logistic regression, decision tree, random forest and XGBoost.
- Test partition is evaluated once for the selected model.

### Yield prediction

- Chronological split, not random: train ≤ 2017, validation 2018, test 2019.
- 2020 is excluded after cleaning because only 37 rows remain and coverage is incomplete.
- Hyperparameters are tuned with `GroupKFold` grouped by year inside the training partition.
- Validation RMSE selects among linear regression, random forest and XGBoost.
- Target is transformed with `log1p` and inverted with `expm1` for reporting.
- The 5th–95th percentile interval comes from validation residuals, not from the test set.

### Fertilizer and irrigation

- 70 / 15 / 15 stratified split: 7,000 / 1,500 / 1,500 rows.
- 5-fold stratified cross-validation on train only.
- Validation macro-F1 selects the algorithm.
- Irrigation uses class weights for the rare `High` class (336 of 10,000 rows).
- Test metrics are computed once.

## 5. Outputs

Training writes:

```text
ml/saved_models/
├── <model>_model.joblib            # persisted preprocessing + estimator
├── <model>_label_encoder.joblib    # classifiers only
├── <model>_metadata.json           # version, features, classes, split, dataset hash, limitations
├── <model>_metrics.json            # candidate comparison, validation and test reports
├── <model>_test_preview.csv        # small prediction preview for audit
├── options.json                    # categorical values observed in training
├── model_index.json                # source of truth for the React /models page and API
└── run_manifest.json               # environment and run summary

ml/evaluation/
├── plots/*.png                     # comparison, confusion matrix, SHAP / importance, scatter
└── reports/*.json                  # per-model report bundles
└── reports/model_comparison.md     # generated summary table
```

The API serves the same files:

- `GET /api/models/status`
- `GET /api/models/metrics`
- `GET /api/models/options`
- `GET /api/models/plots/<filename>.png`

Never edit `*_metrics.json` or `model_index.json` by hand. Re-run training instead. If you change a
feature list, split or algorithm, bump the version string in the corresponding training script.

## 6. Determinism and seeds

- `RANDOM_STATE` is defined once in `ml/preprocessing/common.py`.
- `set_seed()` seeds Python, NumPy and the relevant libraries before each pipeline.
- Estimator fits use fixed seeds; parallel grid-search workers only evaluate independent folds.
- SHAP sampling is seeded where the library exposes a seed.
- Version strings include the training date, e.g. `crop-random-forest-20261207`. This is metadata,
  not a claim that retraining on another date will produce identical bytes.

## 7. Verify the trained artifacts

```bash
.venv/bin/python -m pytest -q
npm run test:web
npm run build
```

The Python suite checks dataset hashes, cleaning invariants, split boundaries (no year overlap),
feature engineering, probability normalisation, label-encoder order, API response shapes and
validation errors. The frontend suite checks the crop-class mapping, reference economics and field
guide integrity.

## 8. Common failures

| Symptom | Cause | Fix |
| --- | --- | --- |
| `libomp.dylib` not found | macOS OpenMP missing | Keep `ml/vendor/libomp.dylib`; run with `DYLD_LIBRARY_PATH="$PWD/ml/vendor"` |
| `ModuleNotFoundError: backend` | Running from another directory | Run from the repository root |
| `FileNotFoundError: ml/datasets/...` | Datasets not present | Restore the CSVs from the repository |
| `Joblib` version warning | Artifacts trained with another scikit-learn | Retrain or pin the versions in `backend/requirements.txt` |
| `422` on a category value | Value never seen in training | Fetch `GET /api/models/options` and use an observed value |
