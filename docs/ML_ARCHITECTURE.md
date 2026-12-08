# ML design record

Status: implemented and verified on 2026-12-07. This document records the machine-learning
decisions; the system diagram and repository map live in [ARCHITECTURE.md](ARCHITECTURE.md).

## 1. Scope and history

The first AgriNova release was a React/Vite client plus an Express API. It ranked crops with a
hand-written weighted scoring function in `src/lib/engine.js` and carried the result into a five-tab
advisory. That release was a useful product shell, but its recommendation was a multi-criteria
score, not a trained model.

Version 2.0 keeps the product shell and replaces the recommendation path with Python training and
inference. The old scoring engine, its tests and the Express server are removed. Field-guide
content remains as reference material and is labelled separately from model output.

## 2. Reference review: SmartKrishi

SmartKrishi is a separate Python/React demonstration project. Its relevant pattern was:

- a labelled crop table with `N, P, K, temperature, humidity, ph, rainfall, label`;
- feature engineering on top of the raw columns;
- comparison of tree/ensemble classifiers;
- a scikit-learn/XGBoost pipeline serialized with joblib;
- a FastAPI inference endpoint;
- report artifacts such as a confusion matrix and feature importance.

AgriNova reuses that *architecture pattern* only: separate training and inference code, persisted
preprocessing, held-out evaluation and a FastAPI service. Its datasets, cleaning, feature
engineering, model selection, evaluation, report generation, wording and UI were independently
built. No SmartKrishi source code, dataset, screenshot, README text or model artifact is included.

## 3. Data decisions

| Model | Dataset | Licence | Rows used | Target |
| --- | --- | --- | ---: | --- |
| Crop recommendation | Kaggle `atharvaingle/crop-recommendation-dataset` | Apache-2.0 | 2,200 | 22 crop labels |
| Yield prediction | Kaggle `akshatgupta7/crop-yield-in-indian-states-dataset` | CC BY-SA 4.0 | 17,986 cleaned of 19,689 | Dataset-reported yield |
| Fertilizer recommendation | Kaggle `miadul/fertilizer-recommendation-dataset` | MIT | 10,000 | 7 fertilizer classes |
| Irrigation need | Kaggle `gauravduttaiiitb/irrigation-water-requirement` | CC0 | 10,000 | Low / Medium / High |

The committed CSVs are byte-for-byte copies of the public files. Cleaning rules, checksums and
licence obligations are in [DATASETS.md](DATASETS.md). The fertilizer and irrigation datasets
appear synthetic; they are documented as pipeline demonstrations, not field-validated agronomy.

## 4. Validation protocol

### 4.1 Crop recommendation

- Raw features: N, P, K, temperature, humidity, pH, rainfall.
- Engineered features: nutrient total, N/P/K shares, temperature-humidity product, rainfall per
  degree, pH balance. The persisted pipeline receives all 14 features.
- Candidates: logistic regression, decision tree, random forest and XGBoost.
- Split: stratified 70% train / 15% validation / 15% test (1,540 / 330 / 330 rows).
- Tuning: 5-fold stratified cross-validation on the training partition only.
- Selection: validation macro-F1. The test partition is evaluated once for the selected pipeline.
- Output: top-k class probabilities plus per-request SHAP contributions for the ranked classes.

### 4.2 Yield prediction

- Features: crop, state, season, crop year, area, annual rainfall, fertilizer, pesticide and
  engineered log/per-hectare terms.
- Target: dataset-reported yield, modelled as `log1p` and inverted with `expm1` for reporting.
- Candidates: linear regression, random forest and XGBoost.
- Split: chronological. Train on 1997–2017, validate on 2018, test on 2019. 2020 is excluded
  after cleaning because only 37 rows remain.
- Tuning: `GroupKFold` grouped by year inside the training partition.
- Selection: validation RMSE. The selected pipeline is refitted on train + validation before the
  single 2019 test evaluation.
- Interval: the 5th–95th percentile of validation log-residuals, inverted to t/ha. It is empirical,
  not a probabilistic guarantee.

### 4.3 Fertilizer recommendation

- Inputs: 19 supplied soil, crop, growth-stage, weather, rotation and previous-season features.
- Target: 7 fertilizer classes.
- Split: stratified 70 / 15 / 15; tuning on train only.
- Candidates: logistic regression, random forest and XGBoost.
- Selection: validation macro-F1; test evaluated once.
- Output: class probabilities and a top-k ranking, never a dose.

### 4.4 Irrigation need

- Inputs: 19 soil, weather, crop-stage, water-source and mulching features.
- Target: Low / Medium / High.
- Split: stratified 70 / 15 / 15; tuning on train only.
- Class weights are used because `High` is rare (336 of 10,000 rows).
- Selection: validation macro-F1, with per-class recall reported separately.
- Output: three class probabilities and a scheduling class, never millimetres or litres.

## 5. Artifact contract

Training writes the following, and the API reads the same files:

```text
ml/saved_models/
├── <model>_model.joblib            persisted preprocessing + estimator
├── <model>_label_encoder.joblib    classifiers only
├── <model>_metadata.json           version, features, split, dataset hash, limitations
├── <model>_metrics.json            candidate comparison, validation and test reports
├── <model>_test_preview.csv        small prediction preview for audit
├── options.json                    categorical values observed in training
├── model_index.json                source of truth for the API and /models page
└── run_manifest.json               environment and run summary
```

`model_index.json` is generated by `ml/training/publish_artifacts.py`. No metric is typed into the
React source or the API by hand. Retraining overwrites the artifacts; the UI reads them through
`/api/models/metrics`.

## 6. Inference design

- Models, encoders, metadata, metrics and options load once during the FastAPI lifespan event.
  A request never trains or reloads a model.
- Request bodies are validated by Pydantic. Unseen categorical values return `422` with a
  field-level message.
- If an artifact is missing or incompatible, the affected endpoint returns
  `503 model_unavailable`; there is no silent fallback to a rule engine.
- The crop pipeline receives raw values and applies its feature engineering before prediction.
  The yield service applies `add_yield_features()` and then calls the persisted
  `TransformedTargetRegressor`.
- Responses include the model version, task and a limitation or disclaimer. The API never presents
  a model class as an agronomic prescription.

## 7. Explainability

- Crop: `shap.TreeExplainer` computes per-request contributions for the ranked classes. The API
  returns the top contributors with direction, input value and display name. If SHAP fails, the
  response keeps its probabilities and sets `explanation_status` to `"unavailable"`.
- Yield: a global SHAP importance plot is generated during training. Per-request SHAP is not
  exposed.
- Fertilizer and irrigation: training writes feature-importance plots. Per-request SHAP is not
  exposed.
- SHAP values are probability contributions, not agronomic weights or causal effects.

## 8. Frontend integration

- `src/lib/api.js` is the only network boundary. It adds a timeout and normalises API errors.
- `/recommend` calls the crop endpoint; `/results` renders the returned probabilities, SHAP
  contributions, model provenance and responsible-use notes.
- `/yield`, `/fertilizer` and `/irrigation` are separate model pages with real API calls and
  loading/error states.
- `/models` reads metrics, candidate comparisons, dataset provenance and plot URLs from the API.
- Field-guide content stays local so the site remains useful for reading, but it is explicitly
  marked as reference guidance. No local score can alter or replace a model result.

## 9. Testing and CI

- Python: dataset hashes and cleaning invariants, chronological split boundaries, feature
  engineering, label-encoder order, probability normalisation, committed artifacts, inference
  output and API validation errors.
- Frontend: crop-label mapping, field-guide integrity, reference economics and range helpers.
- CI installs Python dependencies, runs pytest, installs Node dependencies, runs Vitest and builds
  the production bundle. CI verifies the committed artifacts; it does not retrain models.

## 10. Explicit non-goals

- No claim that the crop classifier predicts profit or agronomic success.
- No claim that state-aggregated yield predictions are farm-specific.
- No claim that synthetic fertilizer or irrigation labels are scientific ground truth.
- No claim that class probabilities are calibrated field confidence or application doses.
- No copied SmartKrishi code, data, screenshots, README text or model artifacts.
