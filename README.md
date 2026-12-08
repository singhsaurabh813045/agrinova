<div align="center">

# 🌱 AgriNova

### Four trained ML models for Indian farms

**Describe a field. Get a ranked crop shortlist, a yield scenario, a fertilizer class and an irrigation-need signal — with the evidence and limitations attached.**

[![Python](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)](https://www.python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![scikit-learn](https://img.shields.io/badge/scikit--learn-1.9-F7931E?logo=scikitlearn&logoColor=white)](https://scikit-learn.org)
[![XGBoost](https://img.shields.io/badge/XGBoost-3.4-189FDD?logo=xgboost&logoColor=white)](https://xgboost.readthedocs.io)
[![React](https://img.shields.io/badge/React-18-149ECA?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![CI](https://github.com/singhsaurabh813045/agrinova/actions/workflows/ci.yml/badge.svg)](https://github.com/singhsaurabh813045/agrinova/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

</div>

<br />

<div align="center">
  <img src="docs/screenshots/01-home-hero.png" alt="AgriNova landing page with a live crop-model sample call" width="100%" />
</div>

> **AgriNova 2.0 is a rebuild.** The first release ranked crops with a hand-written JavaScript
> scoring function. This version removes that engine and serves four independently trained Python
> models through FastAPI. The React interface and the field-guide content remain; the
> recommendation core, evaluation, tests and documentation are new.
>
> Every probability, prediction and performance number shown in the app comes from a training run,
> a persisted artifact or an API response. There are no hardcoded accuracy badges and no rule-based
> scores presented as machine learning.

## What it does

- **Crop recommendation** — ranks 22 crop classes from seven soil and climate values using a
  Random Forest classifier, with per-request SHAP contributions for the ranked crops.
- **Yield prediction** — estimates state-level yield in tonnes per hectare with XGBoost and an
  empirical 5th–95th percentile interval derived from validation residuals.
- **Fertilizer recommendation** — ranks seven fertilizer classes from soil, crop, weather,
  rotation and previous-season context.
- **Irrigation need** — classifies Low / Medium / High irrigation need from soil moisture, weather,
  crop stage, water source and mulching.
- **Model performance** — a dedicated page reads generated metrics, candidate comparisons, dataset
  provenance and 12 evaluation plots from the API.
- **Field guides** — irrigation, nutrition, protection and economics content stays available as
  clearly labelled reference guidance, separate from model output.

## Model portfolio

All four models share one protocol: hyperparameters are tuned on the training partition only, the
validation partition selects the algorithm, and the test partition is evaluated once for the
selected pipeline. No test row is used for selection.

| Model | Task | Selected algorithm | Inputs | Output | Test measurement |
| --- | --- | --- | --- | --- | --- |
| Crop recommendation | 22-class classification | Random Forest | 7 soil/climate values → 14 engineered features | Ranked crops + probabilities + SHAP | Accuracy **0.9939**, macro-F1 **0.9939** (n = 330) |
| Crop yield prediction | Regression | XGBoost | Crop, state, season, year, area, rainfall, fertilizer, pesticide | t/ha + empirical interval | R² **0.9336**, MAE **0.887 t/ha**, RMSE **3.185** (n = 968) |
| Fertilizer recommendation | 7-class classification | Random Forest | 19 soil, crop, weather and rotation features | Ranked classes + probabilities | Accuracy **0.8727**, macro-F1 **0.7659** (n = 1,500) |
| Irrigation need | 3-class classification | Random Forest | 19 soil, weather, crop-stage and water-source features | Low / Medium / High probabilities | Accuracy **0.9960**, macro-F1 **0.9848**, High-class recall **0.98** (n = 1,500) |

These are the generated values in `ml/saved_models/model_index.json` from the training run on
2026-12-07. The `/models` page reads the same artifact through `/api/models/metrics`; retraining
overwrites the numbers rather than requiring a manual edit. See
[model cards](docs/MODEL_CARDS.md) and [dataset provenance](docs/DATASETS.md).

### Why the splits matter

- **Crop:** stratified 70 / 15 / 15, with 5-fold stratified cross-validation on the training
  partition. The 330-row test set is untouched until the final report.
- **Yield:** chronological, not random — train on 1997–2017, validate on 2018, test on 2019.
  2020 is excluded after cleaning because only 37 rows remain. This prevents the model from
  learning from a future year.
- **Fertilizer and irrigation:** stratified 70 / 15 / 15, tuning on the training partition only.
  Irrigation uses class weights for the rare `High` class (336 of 10,000 rows).

## Screenshots

| Crop ranking | Per-class SHAP explanation |
| --- | --- |
| ![Ranked crop results](docs/screenshots/05-results-ranking.png) | ![SHAP contributions](docs/screenshots/06-results-explainability.png) |

| Yield scenario | Fertilizer classes |
| --- | --- |
| ![Yield prediction](docs/screenshots/11-yield-result.png) | ![Fertilizer recommendation](docs/screenshots/12-fertilizer-result.png) |

| Irrigation need | Model performance |
| --- | --- |
| ![Irrigation prediction](docs/screenshots/13-irrigation-result.png) | ![Model performance dashboard](docs/screenshots/07-models-overview.png) |

| Evaluation gallery | Mobile |
| --- | --- |
| ![Generated evaluation plots](docs/screenshots/09-models-gallery.png) | <img src="docs/screenshots/16-mobile-home.png" alt="AgriNova on a 390 px mobile viewport" width="260" /> |

## Architecture

```mermaid
flowchart LR
    Farmer["Farmer / reviewer"] --> Browser["React 18 + Vite<br/>Tailwind UI"]
    Browser -->|"JSON over /api"| API["FastAPI 2.0<br/>Pydantic validation"]
    API --> Registry["Model registry<br/>loaded once at startup"]
    Registry --> Crop["Crop Random Forest<br/>22 classes + SHAP"]
    Registry --> Yield["Yield XGBoost<br/>t/ha + interval"]
    Registry --> Fert["Fertilizer Random Forest<br/>7 classes"]
    Registry --> Irr["Irrigation Random Forest<br/>3 classes"]

    API --> Artifacts[("Joblib pipelines<br/>metadata + metrics JSON")]
    API --> Plots[("Evaluation PNGs")]
    Browser --> Guides["Local field guides<br/>clearly labelled reference"]
```

```mermaid
flowchart TD
    CSV["Public CSV<br/>source + licence + SHA-256"] --> Clean["Clean + engineer<br/>ml/preprocessing"]
    Clean --> Split{"Split policy"}
    Split -->|"Crop / fertilizer / irrigation"| Strat["Stratified 70 / 15 / 15"]
    Split -->|"Yield"| Chrono["Chronological<br/>train ≤2017 · validation 2018 · test 2019"]
    Strat --> Tune["Tune on training partition only"]
    Chrono --> Tune
    Tune --> Select["Select algorithm on validation"]
    Select --> Fit["Fit persisted pipeline"]
    Fit --> Evaluate["Evaluate once on test"]
    Evaluate --> Publish["Publish joblib + metrics + plots"]
    Publish --> Serve["FastAPI registry"]
```

The full design, request flow and repository map are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Quick start

**Prerequisites:** Python 3.11+ (3.13 verified), Node.js 20+, and about 1 GB of free disk space.
No GPU, API key, database or cloud service is required. Inference is CPU-only.

```bash
git clone https://github.com/singhsaurabh813045/agrinova.git
cd agrinova

python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt

npm install
npm start
```

`npm start` runs FastAPI on `http://127.0.0.1:8787` and Vite on `http://localhost:5173`. Open the
Vite URL. The dev server proxies `/api` to FastAPI.

Run the two processes separately if you prefer:

```bash
npm run api     # FastAPI with reload
npm run dev     # Vite
```

### Production build

```bash
npm run build
npm run api:prod
```

FastAPI serves the built React app, the API and the generated plots from a single process on
`http://127.0.0.1:8787`. Build the frontend before starting the API. See
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for environment variables, CORS, process-manager examples
and troubleshooting.

## API

Interactive OpenAPI documentation is available at `/docs` while the API is running.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Process status and model-load count |
| `GET` | `/api/models/status` | Versions, algorithms, classes, features and limitations |
| `GET` | `/api/models/metrics` | Generated metrics, candidate comparisons, plots and dataset records |
| `GET` | `/api/models/options` | Categorical values observed during training |
| `GET` | `/api/models/plots/{filename}` | Generated evaluation PNG |
| `POST` | `/api/crop/recommend` | Rank 22 crop classes |
| `POST` | `/api/yield/predict` | Estimate yield in t/ha with an empirical interval |
| `POST` | `/api/fertilizer/recommend` | Rank 7 fertilizer classes |
| `POST` | `/api/irrigation/predict` | Classify irrigation need as Low / Medium / High |

```bash
curl -s -X POST http://127.0.0.1:8787/api/crop/recommend \
  -H 'Content-Type: application/json' \
  -d '{"n":95,"p":48,"k":45,"temperature":30,"humidity":84,"ph":6.5,"rainfall":220,"top_k":3}'
```

Response fields, request ranges, error shapes and worked examples are in
[docs/API.md](docs/API.md).

## Training from scratch

```bash
source .venv/bin/activate
npm run train
# equivalent: .venv/bin/python -m ml.training.train_all
```

The runner trains crop → yield → fertilizer → irrigation, writes joblib pipelines, metadata,
metrics, predictions previews and 12 plots, then publishes `model_index.json` and `options.json`.
Training is seeded and CPU-only; the reference run took roughly 15 minutes on an Apple Silicon
laptop. A full guide, including the macOS XGBoost/libomp setup, is in
[docs/TRAINING.md](docs/TRAINING.md).

> **macOS note:** XGBoost needs OpenMP. The repository vendors `ml/vendor/libomp.dylib` under the
> LLVM Apache-2.0 licence and preloads it before importing XGBoost. On Linux, use the system
> OpenMP runtime.

## Tests

```bash
npm run test:web          # Vitest
.venv/bin/python -m pytest -q
npm run build
```

**Current suite: 27 Python tests + 9 frontend tests passing.** The Python tests cover dataset
hashes, cleaning invariants, chronological split boundaries, feature engineering, label-encoder
order, probability normalisation, committed artifacts, API response shapes and validation errors.
The frontend tests cover crop-label mapping, reference economics, field-guide integrity and the
ranges helpers.

CI runs the Python and frontend jobs separately. It does not retrain models; it verifies the
committed artifacts and inference path.

## Datasets and licences

| Model | Dataset | Licence | Rows | Target |
| --- | --- | --- | ---: | --- |
| Crop recommendation | [`atharvaingle/crop-recommendation-dataset`](https://www.kaggle.com/datasets/atharvaingle/crop-recommendation-dataset) | Apache-2.0 | 2,200 | 22 balanced crop classes |
| Yield prediction | [`akshatgupta7/crop-yield-in-indian-states-dataset`](https://www.kaggle.com/datasets/akshatgupta7/crop-yield-in-indian-states-dataset) | CC BY-SA 4.0 | 19,689 raw / 17,986 cleaned | Dataset-reported yield |
| Fertilizer recommendation | [`miadul/fertilizer-recommendation-dataset`](https://www.kaggle.com/datasets/miadul/fertilizer-recommendation-dataset) | MIT | 10,000 | 7 fertilizer classes |
| Irrigation need | [`gauravduttaiiitb/irrigation-water-requirement`](https://www.kaggle.com/datasets/gauravduttaiiitb/irrigation-water-requirement) | CC0 | 10,000 | Low / Medium / High |

The CSVs in `ml/datasets/` are copies of the public files. Cleaning rules, SHA-256 checksums,
licence obligations and attribution notes are documented in [docs/DATASETS.md](docs/DATASETS.md).
The yield dataset is CC BY-SA 4.0; downstream reuse must preserve attribution and share-alike
terms.

## Limitations and responsible use

AgriNova is a demonstration platform, not a substitute for local agronomy.

- **Crop model:** the source is a laboratory-style benchmark table, not a multi-location field
  trial. A high probability means the classifier is confident over 22 classes; it is not the
  probability of a profitable harvest. It does not use market prices, variety, irrigation
  reliability or pest history.
- **Yield model:** observations are state-aggregated and cannot explain within-farm variation.
  Predictions for years after 2019 are numeric extrapolations and are flagged as such in the UI.
  Do not use the estimate for a loan, insurance or input purchase.
- **Fertilizer model:** the public dataset appears synthetically generated and its labels are close
  to deterministic. Probabilities can collapse to near 1.0; that is not calibrated field
  confidence. The output is a class, not a dose, grade or schedule.
- **Irrigation model:** the data appears simulated rather than field-measured. The output is a
  scheduling class, not millimetres or litres. It must not automate a valve or pump.
- **Advisory content:** field-guide ranges, economics and calendars are reference material. They
  are labelled separately from model output and do not change the model result.

Confirm any decision with a soil test, local variety trial, KVK or qualified agronomist.

## Repository map

```text
agrinova/
├── src/                       React client
│   ├── components/            Layout and UI primitives
│   ├── data/                  Crop field guides and ML label mapping
│   ├── lib/api.js             The only network boundary
│   └── pages/                 Home, Recommend, Results, Yield, Fertilizer,
│                              Irrigation, Models, Advisory, CropLibrary
├── backend/
│   └── app/
│       ├── main.py            FastAPI app, CORS, errors, optional SPA serving
│       ├── routes/            Health, crop, yield, fertilizer, irrigation, models
│       ├── schemas/           Pydantic request contracts
│       └── services/          Model registry and four inference services
├── ml/
│   ├── datasets/              Four public CSVs
│   ├── preprocessing/         Cleaning and feature engineering
│   ├── training/              One script per model + train_all
│   ├── inference/             SHAP helpers
│   ├── evaluation/            Generated plots and reports
│   ├── saved_models/          Joblib artifacts, metadata, metrics, model index
│   └── vendor/                macOS OpenMP runtime (LLVM Apache-2.0)
├── tests/                     Pytest API/data/inference tests + Vitest
├── docs/                      Architecture, datasets, model cards, API,
│                              training, deployment, screenshots
├── requirements.txt           Python dependencies
└── vite.config.js             Dev proxy, Vitest config, vendor chunks
```

## Documentation

- [Architecture and request flow](docs/ARCHITECTURE.md)
- [Dataset provenance, licences and cleaning](docs/DATASETS.md)
- [Model cards](docs/MODEL_CARDS.md)
- [API reference](docs/API.md)
- [Training guide](docs/TRAINING.md)
- [Deployment guide](docs/DEPLOYMENT.md)
- [ML design record](docs/ML_ARCHITECTURE.md)

## Project history and attribution

AgriNova began as a React/Vite crop-advisory interface with a transparent JavaScript scoring
engine. Version 2.0 keeps that product shell but replaces the recommendation path with trained
Python models. The old `src/lib/engine.js` and Express API have been removed.

SmartKrishi, a separate public demonstration project, was reviewed only as an architecture
reference for separating training and inference and persisting a scikit-learn pipeline. No
SmartKrishi code, dataset, screenshot, README text or model artifact is included in this
repository. Dataset authors retain their respective licences. `ml/vendor/libomp.dylib` is
distributed under the LLVM Apache-2.0 licence; see `ml/vendor/LICENSE-LLVM.txt`.

## Licence

Code is released under the [MIT License](LICENSE). Dataset licences remain with their original
authors and are listed above. Contribution guidelines are in [CONTRIBUTING.md](CONTRIBUTING.md).

<div align="center">
  <sub>Built by <a href="https://github.com/singhsaurabh813045">Saurabh Singh</a> · AgriNova</sub>
</div>
