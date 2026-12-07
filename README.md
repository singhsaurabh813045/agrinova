<div align="center">

# 🌱 AgriNova

### Crop intelligence for Indian farms

**Describe your field. Compare the best crops. Leave with a season plan — not just a crop name.**

[![React](https://img.shields.io/badge/React-18-149ECA?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)](https://expressjs.com)
[![CI](https://github.com/singhsaurabh813045/agrinova/actions/workflows/ci.yml/badge.svg)](https://github.com/singhsaurabh813045/agrinova/actions/workflows/ci.yml)
[![Vitest](https://img.shields.io/badge/Tests-11_passing-6E9F18?logo=vitest&logoColor=white)](#tests)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

</div>

<br />

<div align="center">
  <img src="docs/screenshots/01-home-hero.png" alt="AgriNova landing page with a sample rice recommendation" width="100%" />
</div>

## Overview

AgriNova is a full-stack crop advisory app for Indian farms. It takes a soil test, local climate, water source, previous crop and farm size, then ranks the most suitable seasonal crops using **seven transparent agronomic signals**.

Most crop tools stop at a prediction. AgriNova carries the decision forward into a field plan: stage-wise irrigation, a nutrient schedule, a pest and disease playbook, and a profit model that adjusts to the farmer's acreage, yield and mandi price.

The UI works entirely on its own — the scoring engine runs in the browser, so there is no account, no API key and no network dependency. An Express API exposes the same engine for integrations and can serve the production build as a single service.

> **Independent project.** AgriNova was designed and built from scratch. It addresses the same broad problem as other crop-advisory tools, but all code, data, copy, visual design and screenshots in this repository are original.

## Why AgriNova

- **Explainable by design.** Every recommendation exposes its seven factor scores, the reasons it ranks well and the risks to watch. No black-box prediction.
- **A complete field decision.** The plan continues into water, nutrition, crop protection and economics instead of ending at a crop name.
- **India-first defaults.** 16 crops, 17 states, three seasons, acre-based economics, quintal prices and ₹ formatting.
- **Works without a backend.** The React client computes recommendations locally; the API is optional for the UI.
- **Honest about uncertainty.** Scores are labelled suitability signals, not guaranteed yields, and the interface carries that caveat.
- **Responsive and accessible.** Mobile-first layouts, keyboard focus states, semantic headings and readable contrast.

## Screenshots

All screenshots were captured from the running app at 1440 × 900 (desktop) and 390 × 844 (mobile).

| Feature coverage | Three-step workflow |
| :---: | :---: |
| ![Feature cards](docs/screenshots/02-home-features.png) | ![How it works](docs/screenshots/03-how-it-works.png) |
| **Transparent scoring** | **Farm input form** |
| ![Scoring methodology](docs/screenshots/04-scoring-methodology.png) | ![Recommendation form](docs/screenshots/05-recommend-form.png) |
| **Ranked shortlist** | **Factor-by-factor reasoning** |
| ![Ranked results](docs/screenshots/06-results-ranking.png) | ![Explainability panel](docs/screenshots/07-results-explainability.png) |
| **Advisory overview** | **Stage-wise irrigation** |
| ![Advisory overview](docs/screenshots/08-advisory-overview.png) | ![Irrigation plan](docs/screenshots/09-advisory-irrigation.png) |
| **Crop protection** | **Nutrition schedule** |
| ![Protection playbook](docs/screenshots/10-advisory-protection.png) | ![Nutrition schedule](docs/screenshots/14-advisory-nutrition.png) |
| **Profit calculator** | **Searchable crop library** |
| ![Profit calculator](docs/screenshots/11-advisory-economics.png) | ![Crop library](docs/screenshots/12-crop-library.png) |

<div align="center">
  <img src="docs/screenshots/13-mobile-home.png" alt="AgriNova on a 390 px mobile viewport" width="300" />
</div>

## How the recommendation works

Each crop is evaluated against the farmer's inputs and receives a 0–100 suitability score. The model is deliberately simple enough to audit:

```text
score = 100 × Σ (signal score × weight)
```

| Signal | Weight | What it measures |
| --- | ---: | --- |
| Soil nutrients | 27% | N, P and K compared with the crop's comfortable band (40/30/30 within the signal) |
| Climate fit | 27% | Temperature, humidity and rainfall compared with seasonal norms (40/30/30) |
| Season fit | 10% | Whether the crop belongs to Kharif, Rabi or Zaid |
| Rotation safety | 10% | Legume breaks, family repeats and same-crop penalties |
| Water availability | 10% | Irrigation source capacity against the crop's low/medium/high demand |
| pH balance | 8% | Soil pH against the crop's ideal range |
| Regional fit | 8% | Whether the crop is widely grown in the selected state |

Values inside an ideal range score `1.0`; outside it, the score falls linearly with a tolerance band. The five highest-scoring in-season crops are returned, sorted by score, with water demand and name as deterministic tie-breakers.

**Rotation rules at a glance**

| Previous crop → next crop | Multiplier | Intent |
| --- | ---: | --- |
| Legume → cereal | 1.00 | Reward the nitrogen contribution |
| Cereal → legume | 1.00 | Reward the break in a cereal cycle |
| Same crop | 0.12 | Strongly discourage repeat cropping |
| Same family | 0.38 | Flag shared pest and nutrient pressure |
| Fallow / first crop | 0.95 | Near-neutral clean start |
| Any other transition | 0.82 | Neutral transition with no strong advantage |

The weights and rules live in [`src/lib/engine.js`](src/lib/engine.js); the crop profiles and agronomic bands live in [`src/data/crops.js`](src/data/crops.js).

## Advisory coverage

Every recommended crop opens a five-tab field plan:

1. **Overview** — why the crop fits, risks, sowing window, duration and reference economics.
2. **Irrigation** — seasonal depth, total water for the farmer's acreage, stage-wise windows and water-saving tips based on the selected source.
3. **Nutrition** — N, P and K targets, basal versus top-dress split, stage timing and organic options.
4. **Protection** — scouting notes, organic-first actions and chemical options with label warnings for the crop's main pests and diseases.
5. **Economics** — interactive yield and price sliders, revenue/cost/profit/break-even cards, a cost breakdown and conservative/expected/optimistic scenarios.

The profit model is shared by the UI and API:

```text
revenue          = yield/acre × price/quintal × acres
total cost       = reference cost/acre × acres
profit           = revenue − total cost
break-even yield = total cost ÷ (price × acres)
```

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 18, React Router 7, Tailwind CSS 3, Lucide icons, Recharts |
| Typography | Inter Variable + Manrope Variable (self-hosted via Fontsource) |
| Scoring | Shared JavaScript engine — no runtime ML dependency |
| API | Express 4 with CORS, JSON validation and deterministic fallbacks |
| Build | Vite 6 with manual vendor chunks |
| Tests | Vitest 5 — 11 unit tests across scoring, rotation, data integrity and profit |

## Quick start

**Prerequisites:** Node.js 20+ and npm.

```bash
git clone https://github.com/singhsaurabh813045/agrinova.git
cd agrinova
npm install
npm start
```

Open **http://localhost:5173**. `npm start` runs the Vite dev server and the Express API together.

Prefer the frontend only? The app is fully usable without the API:

```bash
npm run dev
```

### Production build

```bash
npm run build
npm run server
```

The Express server serves the built `dist/` folder when it exists, so the whole app can run as one service on **http://127.0.0.1:8787**. Set `PORT` to override the API port.

### Tests

```bash
npm test
```

```text
Test Files  1 passed (1)
     Tests  11 passed (11)
```

The suite covers range scoring, rotation logic, season filtering, default and Rabi rankings, crop-data integrity, revenue/cost/profit math and Indian currency formatting.

## API reference

Base URL: `http://localhost:8787` while developing.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service status, crop count and signal count |
| `GET` | `/api/meta` | Seasons, states, irrigation methods, weights and default inputs |
| `GET` | `/api/crops?season=rabi` | Crop summaries, optionally filtered by season |
| `GET` | `/api/crops/:id` | Full crop profile |
| `POST` | `/api/recommend` | Ranked recommendations from farm inputs |
| `POST` | `/api/profit` | Revenue, cost, profit and scenarios for a crop |

### Example: recommendation

```bash
curl -s -X POST http://localhost:8787/api/recommend \
  -H "Content-Type: application/json" \
  -d '{
    "state": "West Bengal",
    "season": "kharif",
    "n": 95, "p": 48, "k": 45,
    "ph": 6.5,
    "temperature": 30, "humidity": 84, "rainfall": 220,
    "farmSize": 2.5,
    "previousCrop": "mustard",
    "irrigation": "canal"
  }'
```

Add `?top_k=3` to limit the shortlist. The response includes normalized inputs, ranked crops, reasons, cautions, all seven factor scores and the published weights.

### Example: profit

```bash
curl -s -X POST http://localhost:8787/api/profit \
  -H "Content-Type: application/json" \
  -d '{"cropId":"rice","farmSize":2.5,"yieldPerAcre":22,"pricePerQuintal":2203}'
```

Invalid enum values fall back to safe defaults; unknown crop IDs return `404` with a JSON error.

## Project structure

```text
agrinova/
├─ src/
│  ├─ components/        Layout, logo, buttons, rings, factor bars
│  ├─ data/crops.js      16 crop profiles, states, seasons, advisory data
│  ├─ lib/
│  │  ├─ engine.js       Seven-signal scoring and ranking engine
│  │  ├─ profit.js       Currency formatting and farm economics
│  │  └─ session.js      localStorage analysis persistence
│  ├─ pages/             Home, Recommend, Results, Advisory, CropLibrary
│  └─ App.jsx            Routes
├─ server/index.js       Express API + static production server
├─ tests/engine.test.js  Vitest suite
├─ docs/screenshots/     Live product screenshots used in this README
├─ public/               Favicon and static assets
└─ vite.config.js        Dev proxy, Vitest config, vendor chunks
```

### Routes

| Route | Screen |
| --- | --- |
| `/` | Landing page and methodology |
| `/recommend` | Farm input form |
| `/results` | Ranked shortlist and explainability |
| `/advisory/:cropId?tab=irrigation` | Five-tab field plan |
| `/crops` | Searchable crop library |

The last analysis is stored in `localStorage` under `agrinova:last-analysis`, so results and advisory pages survive a refresh. Visiting `/results` without an analysis redirects to the form.

## Data and limitations

- Crop ranges, durations, input costs, yields and prices are **reference values** compiled for a planning demo. They are not a substitute for a soil test, local variety trials or mandi rates.
- Suitability scores are relative to the inputs and season provided. A high score means "strong fit for these assumptions", not a promise of yield.
- The model does not yet ingest live weather, satellite imagery, soil-lab PDFs or district-level market feeds.
- Pesticide guidance is illustrative and must always follow the current product label and local agricultural rules. Consult a KVK or agriculture officer before committing a field.

## Roadmap

- [ ] Soil Health Card PDF import and automatic N/P/K extraction
- [ ] Live weather and rainfall forecasts by district
- [ ] Regional-language interface (Hindi, Marathi, Bengali, Telugu)
- [ ] Offline-first PWA for low-connectivity areas
- [ ] Variety-level sowing windows and seed rates
- [ ] Deployed public demo with shareable analysis links

## Author

**Saurabh Singh** — AI/ML Engineer, B.Tech @ VIT Bhopal

- GitHub: [@singhsaurabh813045](https://github.com/singhsaurabh813045)
- Email: [singhsaurabh813045@gmail.com](mailto:singhsaurabh813045@gmail.com)

If you find the project useful, a ⭐ helps others discover it.

## License

Released under the [MIT License](LICENSE). © 2026 Saurabh Singh.
