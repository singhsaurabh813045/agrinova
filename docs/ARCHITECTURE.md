# Architecture

AgriNova is a Python-first ML application with a preserved React client. The ML lifecycle lives in
`ml/`, inference lives in `backend/`, and the browser only calls the API.

## System context

```mermaid
flowchart LR
    Farmer["Farmer / reviewer"] --> Browser["React 18 + Vite<br/>Tailwind UI"]
    Browser -->|"JSON over /api"| API["FastAPI 2.0<br/>Pydantic validation"]
    API --> Registry["Model registry<br/>load once at startup"]
    Registry --> Crop["Crop Random Forest<br/>22 classes"]
    Registry --> Yield["Yield XGBoost<br/>regression"]
    Registry --> Fert["Fertilizer Random Forest<br/>7 classes"]
    Registry --> Irr["Irrigation Random Forest<br/>3 classes"]

    Crop --> SHAP["SHAP explainer<br/>per request"]
    Yield --> SHAP
    API --> Artifacts[("Joblib artifacts<br/>metadata + metrics JSON")]
    API --> Plots[("Evaluation PNGs")]
    Browser --> Guide["Local field guides<br/>irrigation, nutrition, protection, economics"]
    Guide -.->|"clearly labelled reference"| Browser
```

## Training pipeline

```mermaid
flowchart TD
    CSV["Public CSV<br/>source + licence + SHA-256"] --> Load["Load + clean<br/>ml/preprocessing"]
    Load --> Split{"Split policy"}
    Split -->|"Crop / fertilizer / irrigation"| Strat["Stratified 70 / 15 / 15"]
    Split -->|"Yield"| Chrono["Chronological<br/>train ≤2017 · val 2018 · test 2019"]
    Strat --> Tune["Grid search<br/>5-fold CV on train only"]
    Chrono --> TuneG["Grid search<br/>GroupKFold by year on train only"]
    Tune --> Select["Select algorithm<br/>on validation"]
    TuneG --> Select
    Select --> Fit["Fit final pipeline<br/>on train"]
    Fit --> Test["Evaluate once<br/>on test"]
    Test --> Persist["Persist joblib + metrics JSON<br/>+ plots + model index"]
    Persist --> Serve["FastAPI registry"]
```

## Request flow

```mermaid
sequenceDiagram
    participant U as Browser
    participant V as Vite (dev) / FastAPI (prod)
    participant R as Model registry
    participant M as Persisted pipeline
    participant S as SHAP

    U->>V: POST /api/crop/recommend
    V->>R: validate with Pydantic
    R->>M: predict_proba on engineered features
    M-->>R: 22 class probabilities
    R->>S: TreeExplainer for this input
    S-->>R: per-class contributions
    R-->>U: ranked classes + SHAP + model version
```

- Models load during the FastAPI lifespan event. A request never retrains.
- Missing artifacts produce `503 model_unavailable`, not a silent fallback.
- SHAP is optional at runtime. The crop endpoint returns probabilities plus
  `explanation_status: "unavailable"` if the explainer fails.
- The yield interval is computed from validation residuals stored in metadata; the test set is not
  reused to fit the interval.

## Repository layout

```text
agrinova/
├── src/                        React client
│   ├── components/             Layout, UI primitives
│   ├── data/
│   │   ├── crops.js            Field-guide profiles (reference content)
│   │   ├── extraCrops.js       Guides for remaining ML classes
│   │   └── mlCrops.js          ML label → field-guide mapping
│   ├── lib/
│   │   ├── api.js              Only network boundary
│   │   ├── ranges.js           Reference-band display helpers
│   │   ├── profit.js           Reference economics
│   │   └── session.js          localStorage persistence
│   └── pages/                  Home, Recommend, Results, Yield,
│                               Fertilizer, Irrigation, Models, Advisory, CropLibrary
├── backend/
│   ├── app/
│   │   ├── main.py             FastAPI app, CORS, error handlers, optional SPA serving
│   │   ├── config.py           paths + environment
│   │   ├── routes/             health, crop, yield, fertilizer, irrigation, models
│   │   ├── schemas/            Pydantic request contracts
│   │   ├── services/           registry + four inference services
│   │   └── utils/              presentation metadata, validation helpers
│   └── requirements.txt
├── requirements.txt            Top-level Python dependency entry point
├── ml/
│   ├── datasets/               Four public CSVs (not modified by hand)
│   ├── preprocessing/          loading, cleaning, feature engineering
│   ├── training/               one script per model + train_all + artifact publisher
│   ├── inference/              SHAP helpers
│   ├── evaluation/
│   │   ├── plots/              generated PNGs
│   │   └── reports/            generated JSON + comparison markdown
│   ├── saved_models/           joblib, metadata, metrics, options, model index
│   └── vendor/libomp.dylib     macOS OpenMP runtime (LLVM Apache-2.0)
├── tests/                      pytest API/data/inference tests + Vitest
├── docs/                       architecture, datasets, model cards, API, training, deployment
├── public/                     favicon and static assets
└── vite.config.js              dev proxy, Vitest config, vendor chunks
```

## Runtime modes

| Mode | Web | API | API base |
| --- | --- | --- | --- |
| Development | Vite `:5173` | uvicorn `:8787` | Vite proxy `/api` |
| Production | FastAPI static `dist/` | same process `:8787` | same origin |

The React client stays at the repository root. Moving ~5,000 lines of working UI would add churn
without changing the architecture; the ML/API split is enforced by directories and process
boundaries instead.

## Design decisions

1. **Persist the whole pipeline, not just the estimator.** Feature engineering that happens inside
   scikit-learn transformers is saved with the model; raw-feature engineering that happens outside
   is versioned in `ml/preprocessing` and tested independently.
2. **Validation selects, test reports.** Test rows never inform hyperparameters, algorithm choice or
   the yield interval.
3. **No UI-side scores.** The old JavaScript heuristic engine is deleted. React displays API values
   or generated artifact values only.
4. **Advisory content is separate.** Crop field guides remain useful when the API is offline, but
   they are labelled as reference guidance, not model output.
5. **Synthetic data is disclosed.** Fertilizer and irrigation results carry a visible warning and
   near-deterministic probabilities are explained rather than hidden.
6. **CPU-only and local-first.** No cloud ML service, account, database or API key is needed.
