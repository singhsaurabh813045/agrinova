# Contributing to AgriNova

AgriNova is a small full-stack ML project. Contributions are welcome when they preserve the
project's core rule: **model output must come from a trained artifact and must be reported with its
measured metrics and limitations.**

## Development setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
npm install
npm start
```

Run the checks before opening a pull request:

```bash
npm run test:web
.venv/bin/python -m pytest -q
npm run build
```

## What to change where

| Area | Location |
| --- | --- |
| React pages and components | `src/` |
| Network boundary | `src/lib/api.js` |
| FastAPI routes and schemas | `backend/app/routes/`, `backend/app/schemas/` |
| Inference services | `backend/app/services/` |
| Cleaning and feature engineering | `ml/preprocessing/` |
| Training and evaluation | `ml/training/` |
| Generated artifacts | `ml/saved_models/`, `ml/evaluation/` |
| Tests | `tests/` |
| Documentation | `docs/` |

The React client must not compute a crop/fertilizer/irrigation score of its own. It may display API
values, generated artifact values, and clearly labelled reference field-guide content.

## Changing a model

1. Change the training script or the committed public dataset.
2. Bump the model version string in the script.
3. Run `npm run train`.
4. Run the test suite and `npm run build`.
5. Commit the regenerated artifacts, plots and metrics with the code change.
6. Update the relevant model card and dataset note if inputs, splits or caveats changed.

Do not hand-edit `ml/saved_models/*_metrics.json`, `model_index.json` or the plots. They are
generated outputs.

## Changing a dataset

- Keep the source URL, licence and SHA-256 in the metadata.
- Do not remove or alter attribution required by the dataset licence.
- Record cleaning rules and row counts in `docs/DATASETS.md`.
- Add or update data-integrity tests in `tests/`.
- If a dataset is synthetic, aggregated or otherwise limited, say so in the UI and documentation.

## Adding an API endpoint

- Define a Pydantic request/response contract in `backend/app/schemas/`.
- Put inference logic in `backend/app/services/`, not in the route handler.
- Return model metadata and limitations where relevant.
- Add success and validation-error tests.
- Document the endpoint in `docs/API.md`.

## Pull requests

Please include:

- a short description of the change and the user-visible effect;
- the commands you ran and their results;
- any metric or dataset change, with the generated evidence;
- updated screenshots if the UI changed.

## Attribution

Dataset licences remain with their original authors. The code is MIT-licensed. If you add code or
content from another project, include its licence and attribution and confirm compatibility before
submitting.
