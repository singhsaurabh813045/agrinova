"""Fertilizer recommendation API tests."""

from __future__ import annotations

BASE = {
    "soil_type": "Loamy",
    "soil_ph": 6.5,
    "soil_moisture": 35,
    "organic_carbon": 0.8,
    "electrical_conductivity": 0.5,
    "nitrogen_level": 90,
    "phosphorus_level": 45,
    "potassium_level": 50,
    "temperature": 28,
    "humidity": 70,
    "rainfall": 150,
    "crop_type": "Rice",
    "crop_growth_stage": "Vegetative",
    "season": "Kharif",
    "irrigation_type": "Canal",
    "previous_crop": "Wheat",
    "region": "East",
    "fertilizer_used_last_season": 100,
    "yield_last_season": 4.5,
    "top_k": 3,
}


def test_fertilizer_recommendation_uses_model_probabilities(client):
    response = client.post("/api/fertilizer/recommend", json=BASE)
    assert response.status_code == 200
    payload = response.json()
    recommendations = payload["recommendations"]
    assert len(recommendations) == 3
    probabilities = [item["probability"] for item in recommendations]
    assert probabilities == sorted(probabilities, reverse=True)
    assert all(0.0 <= value <= 1.0 for value in probabilities)
    assert all(item["note"] for item in recommendations)
    assert "synthetic" in payload["disclaimer"].lower()
    assert payload["model"]["algorithm"] == "random_forest"


def test_fertilizer_rejects_unseen_categories(client):
    response = client.post("/api/fertilizer/recommend", json={**BASE, "region": "Mars"})
    assert response.status_code == 422
    assert "region" in response.json()["message"]
