# API reference

Base URL in development: `http://127.0.0.1:8787`

The service is a FastAPI application. Interactive OpenAPI docs are available at `/docs` and the raw
schema at `/openapi.json` while the server is running.

```bash
npm run api
# or
.venv/bin/python -m uvicorn backend.app.main:app --reload --port 8787
```

All models are loaded once during application startup. A request never trains or reloads a model.

## Endpoint summary

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Process status and model-load count |
| `GET` | `/api/models/status` | Versions, algorithms, classes, features and limitations |
| `GET` | `/api/models/metrics` | Generated metrics, candidate comparisons, plots and dataset records |
| `GET` | `/api/models/options` | Categorical values observed during training |
| `GET` | `/api/models/plots/{filename}` | Generated PNG evaluation plot |
| `POST` | `/api/crop/recommend` | Rank 22 crop classes |
| `POST` | `/api/yield/predict` | Estimate yield in t/ha with an empirical interval |
| `POST` | `/api/fertilizer/recommend` | Rank 7 fertilizer classes |
| `POST` | `/api/irrigation/predict` | Classify irrigation need as Low / Medium / High |

## Health

```bash
curl -s http://127.0.0.1:8787/api/health
```

```json
{
  "status": "ok",
  "service": "AgriNova ML API",
  "version": "2.0.0",
  "models_loaded": 4,
  "models_expected": 4,
  "models": {
    "crop": true,
    "yield": true,
    "fertilizer": true,
    "irrigation": true
  },
  "timestamp": "2026-12-07T09:00:00+00:00"
}
```

`models_loaded` and the boolean map are the runtime truth. If an artifact is missing, the service
still starts and the affected endpoint returns `503 model_unavailable`.

## Crop recommendation

`POST /api/crop/recommend`

| Field | Type | Range | Meaning |
| --- | --- | --- | --- |
| `n` | number | 0–300 | Soil nitrogen, kg/ha |
| `p` | number | 0–300 | Soil phosphorus, kg/ha |
| `k` | number | 0–300 | Soil potassium, kg/ha |
| `temperature` | number | -10–60 | Mean temperature, °C |
| `humidity` | number | 0–100 | Relative humidity, % |
| `ph` | number | 0–14 | Soil pH |
| `rainfall` | number | 0–5000 | Seasonal rainfall, mm |
| `top_k` | integer | 1–10, default 5 | Number of classes to return |

```bash
curl -s -X POST http://127.0.0.1:8787/api/crop/recommend \
  -H 'Content-Type: application/json' \
  -d '{
    "n": 95, "p": 48, "k": 45,
    "temperature": 30, "humidity": 84,
    "ph": 6.5, "rainfall": 220,
    "top_k": 3
  }'
```

Response shape (abridged):

```json
{
  "inputs": { "n": 95.0, "p": 48.0, "k": 45.0, "top_k": 3.0 },
  "recommendations": [
    {
      "rank": 1,
      "crop_id": "rice",
      "crop": "Rice",
      "local_name": "Paddy · धान",
      "icon": "🌾",
      "probability": 0.468,
      "confidence": 0.468,
      "shap_contributions": [
        {
          "feature": "rainfall",
          "display_name": "Rainfall",
          "contribution": 0.12327,
          "direction": "supports",
          "input_value": 220.0,
          "unit": "mm",
          "formatted_value": "220.0 mm"
        }
      ],
      "reasons": ["Rainfall (220.0 mm) pushed the model probability for Rice upward."],
      "cautions": ["The model only sees seven soil and climate features; ..."]
    }
  ],
  "model": {
    "algorithm": "random_forest",
    "version": "crop-random-forest-20261207",
    "task": "classification"
  },
  "generated_at": "2026-12-07T09:00:00+00:00",
  "disclaimer": "...",
  "explanation_status": "available"
}
```

`explanation_status` is `"available"` or `"unavailable"`. If SHAP fails, probabilities and reasons
are still returned, with empty `shap_contributions`.

## Yield prediction

`POST /api/yield/predict`

| Field | Type | Range | Meaning |
| --- | --- | --- | --- |
| `crop` | string | training category | Crop label, e.g. `Rice` |
| `state` | string | training category | Indian state, e.g. `West Bengal` |
| `season` | string | training category | `Kharif`, `Rabi`, `Summer`, `Whole Year`, `Autumn`, `Winter` |
| `year` | integer | 1997–2030 | Crop year |
| `area` | number | > 0 | Area in hectares |
| `annual_rainfall` | number | 0–7000 | Annual rainfall, mm |
| `fertilizer` | number | ≥ 0 | Dataset reporting units, state-aggregated |
| `pesticide` | number | ≥ 0 | Dataset reporting units, state-aggregated |

```bash
curl -s -X POST http://127.0.0.1:8787/api/yield/predict \
  -H 'Content-Type: application/json' \
  -d '{
    "crop": "Rice", "state": "West Bengal", "season": "Kharif",
    "year": 2019, "area": 1000, "annual_rainfall": 1500,
    "fertilizer": 120000, "pesticide": 2000
  }'
```

```json
{
  "prediction": {
    "yield_t_per_ha": 1.92,
    "lower_t_per_ha": 1.26,
    "upper_t_per_ha": 2.858,
    "interval_method": "Empirical 5th–95th percentile of validation log-residuals; not a probabilistic guarantee.",
    "confidence_flag": "within_year_coverage",
    "context_note": "State-level estimate for Rice in West Bengal during Kharif. ..."
  },
  "metrics": { "mae": 0.887, "rmse": 3.185, "r2": 0.9336, "n": 968.0 },
  "limitations": ["..."]
}
```

- `confidence_flag` is `within_year_coverage` for years ≤ 2019 and `year_extrapolation` for later
  years. The latter is a scenario, not a forecast.
- The interval comes from validation residuals. It is not a model-produced quantile or a
  probabilistic confidence guarantee.

## Fertilizer recommendation

`POST /api/fertilizer/recommend`

The model consumes 19 features. `top_k` is 1–7 and defaults to 3.

```bash
curl -s -X POST http://127.0.0.1:8787/api/fertilizer/recommend \
  -H 'Content-Type: application/json' \
  -d '{
    "soil_type": "Loamy", "soil_ph": 6.5, "soil_moisture": 35,
    "organic_carbon": 0.8, "electrical_conductivity": 0.5,
    "nitrogen_level": 90, "phosphorus_level": 45, "potassium_level": 50,
    "temperature": 28, "humidity": 70, "rainfall": 150,
    "crop_type": "Rice", "crop_growth_stage": "Vegetative",
    "season": "Kharif", "irrigation_type": "Canal",
    "previous_crop": "Wheat", "region": "East",
    "fertilizer_used_last_season": 100, "yield_last_season": 4.5,
    "top_k": 3
  }'
```

Response:

```json
{
  "recommendations": [
    {
      "fertilizer": "NPK",
      "probability": 1.0,
      "confidence": 1.0,
      "note": "Balanced N-P-K blend. Confirm the grade and dose against the soil test rather than using a generic blend."
    }
  ],
  "model": { "algorithm": "random_forest", "version": "fertilizer-random-forest-20261207" },
  "disclaimer": "This public dataset appears to be synthetically generated ..."
}
```

The near-1.0 probabilities are genuine outputs from a dataset whose synthetic labels are close to
deterministic. They are **not** calibrated field confidence and must not be converted into a dose.

Categorical fields must be values observed during training. Fetch them from
`GET /api/models/options`; unseen values return `422`.

## Irrigation prediction

`POST /api/irrigation/predict`

The model consumes 19 features and returns all three class probabilities.

```bash
curl -s -X POST http://127.0.0.1:8787/api/irrigation/predict \
  -H 'Content-Type: application/json' \
  -d '{
    "soil_type": "Loamy", "soil_ph": 6.5, "soil_moisture": 22,
    "organic_carbon": 0.8, "electrical_conductivity": 0.5,
    "temperature_c": 31, "humidity": 60, "rainfall_mm": 5,
    "sunlight_hours": 8, "wind_speed_kmh": 10,
    "crop_type": "Rice", "crop_growth_stage": "Flowering",
    "season": "Kharif", "irrigation_type": "Canal",
    "water_source": "River", "field_area_hectare": 1.2,
    "mulching_used": "No", "previous_irrigation_mm": 30,
    "region": "East"
  }'
```

```json
{
  "irrigation_need": "High",
  "action": "Moisture demand is classified as high. Inspect the field now and prioritise the most moisture-sensitive stage; do not irrigate blindly if the soil is already saturated.",
  "confidence": 0.997,
  "class_probabilities": { "High": 0.997, "Medium": 0.003, "Low": 0.0 },
  "model": { "algorithm": "random_forest", "version": "irrigation-random-forest-20261207" },
  "disclaimer": "This public dataset appears to be simulated ..."
}
```

`class_probabilities` always contains all three keys and sums to approximately 1.0. The output is a
scheduling class, not millimetres or litres.

## Model metadata

### Status

```bash
curl -s http://127.0.0.1:8787/api/models/status
```

Returns each model's `loaded` flag, algorithm, version, task, test/validation metrics, classes,
features, limitations and any load error.

### Metrics

```bash
curl -s http://127.0.0.1:8787/api/models/metrics
```

Returns:

- `generated_at`: timestamp written by the training runner;
- `selection_policy`: the training/validation/test rule;
- `models.<key>`: the generated metrics JSON for each model, including candidate comparisons;
- `plots`: title, filename and API URL for every generated PNG;
- `datasets`: source, licence, SHA-256, byte size and target for every CSV.

### Options

```bash
curl -s http://127.0.0.1:8787/api/models/options
```

Returns the categorical values observed during training for yield, fertilizer and irrigation. The
React forms use this endpoint to avoid sending an unseen category.

### Plots

```bash
curl -s -o crop_cm.png http://127.0.0.1:8787/api/models/plots/crop_confusion_matrix.png
```

Only `*.png` basenames inside `ml/evaluation/plots/` are served. Path traversal returns `404`.

## Errors

All errors are JSON.

| Status | Shape | When |
| --- | --- | --- |
| `422` | `{ "error": "validation_error", "detail": [{ "field", "message", "type" }] }` | Pydantic range/type failure or unseen category |
| `404` | `{ "error": "not_found" }` or `{ "error": "request_error" }` | Unknown route or missing plot |
| `503` | `{ "error": "model_unavailable", "message": "..." }` | Artifact did not load |
| `500` | `{ "error": "internal_error" }` | Unhandled server error |

Example validation error:

```json
{
  "error": "validation_error",
  "message": "Some request fields are missing or outside the accepted range.",
  "detail": [
    {
      "field": "body.ph",
      "message": "Input should be less than or equal to 14",
      "type": "less_than_equal"
    }
  ]
}
```

## CORS and static serving

- CORS origins come from `AGRINOVA_CORS_ORIGINS` (comma-separated). Defaults:
  `http://localhost:5173,http://127.0.0.1:5173`.
- In development, Vite proxies `/api` to `http://127.0.0.1:8787`.
- If `dist/` exists, FastAPI serves the built React app at `/` and assets at `/assets/*`. Unknown
  `/api/*` routes still return a JSON 404 instead of the SPA shell.
