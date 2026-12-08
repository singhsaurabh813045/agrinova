"""Irrigation-need API tests."""

from __future__ import annotations

BASE = {
    "soil_type": "Loamy",
    "soil_ph": 6.5,
    "soil_moisture": 22,
    "organic_carbon": 0.8,
    "electrical_conductivity": 0.5,
    "temperature_c": 31,
    "humidity": 60,
    "rainfall_mm": 5,
    "sunlight_hours": 8,
    "wind_speed_kmh": 10,
    "crop_type": "Rice",
    "crop_growth_stage": "Flowering",
    "season": "Kharif",
    "irrigation_type": "Canal",
    "water_source": "River",
    "field_area_hectare": 1.2,
    "mulching_used": "No",
    "previous_irrigation_mm": 30,
    "region": "East",
}


def test_irrigation_prediction_returns_all_class_probabilities(client):
    response = client.post("/api/irrigation/predict", json=BASE)
    assert response.status_code == 200
    payload = response.json()
    assert payload["irrigation_need"] in {"Low", "Medium", "High"}
    assert set(payload["class_probabilities"]) == {"Low", "Medium", "High"}
    assert abs(sum(payload["class_probabilities"].values()) - 1.0) < 0.01
    assert payload["class_probabilities"][payload["irrigation_need"]] == max(
        payload["class_probabilities"].values()
    )
    assert payload["action"]
    assert "not a millimetre" in payload["disclaimer"]
    assert payload["model"]["algorithm"] == "random_forest"


def test_irrigation_rejects_invalid_humidity(client):
    response = client.post("/api/irrigation/predict", json={**BASE, "humidity": 140})
    assert response.status_code == 422
