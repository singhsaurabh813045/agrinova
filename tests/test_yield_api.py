"""Yield prediction API tests, including the year-extrapolation flag."""

from __future__ import annotations

BASE = {
    "crop": "Rice",
    "state": "West Bengal",
    "season": "Kharif",
    "year": 2019,
    "area": 1000,
    "annual_rainfall": 1500,
    "fertilizer": 120000,
    "pesticide": 2000,
}


def test_yield_prediction_returns_ordered_interval_and_real_metrics(client):
    response = client.post("/api/yield/predict", json=BASE)
    assert response.status_code == 200
    payload = response.json()
    prediction = payload["prediction"]
    assert prediction["yield_t_per_ha"] >= 0
    assert prediction["lower_t_per_ha"] <= prediction["yield_t_per_ha"]
    assert prediction["yield_t_per_ha"] <= prediction["upper_t_per_ha"]
    assert prediction["confidence_flag"] == "within_year_coverage"
    assert payload["model"]["algorithm"] == "xgboost"
    assert 0 < payload["metrics"]["n"]
    assert payload["metrics"]["r2"] <= 1.0
    assert payload["limitations"]


def test_yield_prediction_flags_future_years(client):
    response = client.post("/api/yield/predict", json={**BASE, "year": 2026})
    assert response.status_code == 200
    prediction = response.json()["prediction"]
    assert prediction["confidence_flag"] == "year_extrapolation"
    assert "beyond" in prediction["context_note"]


def test_unknown_crop_or_state_is_rejected(client):
    bad_crop = client.post("/api/yield/predict", json={**BASE, "crop": "Dragonfruit"})
    assert bad_crop.status_code == 422
    bad_state = client.post("/api/yield/predict", json={**BASE, "state": "Atlantis"})
    assert bad_state.status_code == 422
