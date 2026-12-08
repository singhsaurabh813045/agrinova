# Deployment guide

AgriNova has two processes in development and one in production:

- **Development:** Vite on `:5173`, FastAPI on `:8787`, Vite proxies `/api`.
- **Production:** FastAPI serves the built React app and the API on one port (`8787` by default).

All inference is CPU-only. The four joblib artifacts total about 8 MB; model loading happens once at
startup, not per request.

## Prerequisites

- macOS, Linux or Windows with Python 3.11+.
- Node.js 20+ for building the frontend.
- No GPU, API key, database or external ML service.

## Local development

```bash
git clone https://github.com/singhsaurabh813045/agrinova.git
cd agrinova

python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

npm install

# Terminal 1 — FastAPI
.venv/bin/python -m uvicorn backend.app.main:app --reload --port 8787

# Terminal 2 — Vite
npm run dev
```

Open <http://localhost:5173>. Or run both with:

```bash
npm start
```

`npm run api` uses the local `.venv` interpreter. Adjust the script or activate the virtualenv if you
use another environment name.

## Production build on the host

```bash
.venv/bin/python -m pip install -r requirements.txt
npm ci
npm run build
npm run api:prod
```

`npm run api:prod` binds `0.0.0.0:8787`. FastAPI detects `dist/` and serves:

- `/` and client routes → `dist/index.html`;
- `/assets/*` → hashed Vite assets;
- `/api/*` → JSON API;
- `/docs` → interactive OpenAPI UI.

Open <http://127.0.0.1:8787>. No separate web server is required.

**Important:** build the frontend *before* starting the API. If `dist/` is missing, FastAPI still
serves the API but `/` has no UI.

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `AGRINOVA_CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated origins allowed by CORS |
| `VITE_API_BASE_URL` | empty | Build-time API base URL; leave empty for the dev proxy or same-origin production |
| `PORT` / uvicorn `--port` | `8787` | Listening port |

AgriNova does not load `.env` automatically. Export variables in the shell, a process manager or a
platform dashboard. `.env.example` documents the available names.

### CORS in production

When the UI and API are served from the same FastAPI process, CORS is not needed. If the frontend is
hosted separately, set the exact origin:

```bash
export AGRINOVA_CORS_ORIGINS="https://agrinova.example.com"
```

Do not use `*` with credentials enabled.

## Process manager example (macOS/Linux)

Create `~/Library/LaunchAgents` on macOS or a systemd unit on Linux. A simple systemd unit:

```ini
[Unit]
Description=AgriNova ML API
After=network.target

[Service]
WorkingDirectory=/opt/agrinova
Environment=AGRINOVA_CORS_ORIGINS=https://agrinova.example.com
ExecStart=/opt/agrinova/.venv/bin/python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8787
Restart=always

[Install]
WantedBy=multi-user.target
```

Put a reverse proxy (Caddy, nginx, Cloudflare Tunnel) in front for TLS. Proxy `/api/*`, `/assets/*`
and `/` to `127.0.0.1:8787`; do not proxy `/docs` publicly unless you intend to expose it.

## Health checks

```bash
curl -fsS http://127.0.0.1:8787/api/health
```

A healthy response has `"models_loaded": 4` and all four booleans `true`. If a model artifact is
missing, the API still starts but that endpoint returns `503 model_unavailable`. Check the process
log for `Model registry ready: 4/4 loaded`.

Suggested probe interval: 30 seconds, timeout 5 seconds, start period 20 seconds.

## Resource expectations

- Disk: about 8 MB of model artifacts, 4 MB of datasets, plus Node modules at build time.
- Memory: roughly 300–500 MB with all four scikit-learn/XGBoost pipelines and the SHAP explainers.
- CPU: any modern x86-64 or Apple Silicon CPU. No CUDA.
- Cold start: a few seconds to load joblib artifacts; SHAP explainers are created lazily on the first
  crop or yield explanation request.

## Updating a model

1. Change the training script or data.
2. Bump the version string in that script.
3. Run `npm run train`.
4. Run `npm run test` and `npm run build`.
5. Commit the regenerated `ml/saved_models/` and `ml/evaluation/` artifacts with the code change.
6. Restart the API process. Loading happens at startup, so a restart is required.

Do not hot-swap joblib files under a running process.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Frontend says “Could not reach the AgriNova API” | FastAPI not running or wrong port | Start `npm run api`; confirm `/api/health` |
| `npm run build` passes but `/` is blank | `dist/` missing when API started | Run `npm run build`, restart FastAPI |
| CORS error in the browser console | Origin not listed | Set `AGRINOVA_CORS_ORIGINS` and restart |
| 503 on one model | Artifact missing or incompatible | Check API log; retrain that model |
| XGBoost fails to load on macOS | OpenMP missing | Keep `ml/vendor/libomp.dylib`; see `docs/TRAINING.md` |
