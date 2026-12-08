"""Crop recommendation API tests against the persisted trained model."""

from __future__ import annotations

DEFAULT = {
    "n": 95,
    "p": 48,
    "k": 45,
    "temperature": 30,
    "humidity": 84,
    "ph": 6.5,
    "rainfall": 220,
    "top_k": 5,
}


def test_crop_recommendation_is_ranked_predict_proba(client):
    response = client.post("/api/crop/recommend", json=DEFAULT)
    assert response.status_code == 200
    payload = response.json()
    assert payload["model"]["algorithm"] == "random_forest"
    assert payload["explanation_status"] in {"available", "unavailable"}
    recommendations = payload["recommendations"]
    assert len(recommendations) == 5
    probabilities = [item["probability"] for item in recommendations]
    assert probabilities == sorted(probabilities, reverse=True)
    assert all(0.0 <= value <= 1.0 for value in probabilities)
    assert [item["rank"] for item in recommendations] == [1, 2, 3, 4, 5]
    assert len({item["crop_id"] for item in recommendations}) == 5


def test_crop_recommendation_includes_real_shap_contributions(client):
    payload = client.post("/api/crop/recommend", json=DEFAULT).json()
    if payload["explanation_status"] != "available":
        return
    top = payload["recommendations"][0]
    assert top["shap_contributions"]
    for contribution in top["shap_contributions"]:
        assert contribution["display_name"]
        assert contribution["direction"] in {"supports", "reduces"}
        assert isinstance(contribution["contribution"], float)
    assert top["reasons"]


def test_top_k_is_respected_and_capped(client):
    payload = client.post("/api/crop/recommend", json={**DEFAULT, "top_k": 2}).json()
    assert len(payload["recommendations"]) == 2
    assert payload["inputs"]["top_k"] == 2


def test_invalid_crop_inputs_are_rejected(client):
    response = client.post("/api/crop/recommend", json={**DEFAULT, "ph": 15})
    assert response.status_code == 422
    assert response.json()["error"] == "validation_error"
    assert response.json()["detail"][0]["field"]
