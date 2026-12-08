"""API smoke tests for health and model metadata."""

from __future__ import annotations


def test_health_reports_all_models(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["models_loaded"] == 4
    assert payload["models_expected"] == 4
    assert all(payload["models"].values())


def test_status_contains_real_versions_and_metrics(client):
    response = client.get("/api/models/status")
    assert response.status_code == 200
    payload = response.json()
    assert set(payload["models"]) == {"crop", "yield", "fertilizer", "irrigation"}
    for key, model in payload["models"].items():
        assert model["loaded"] is True, key
        assert model["algorithm"], key
        assert model["version"], key
        assert model["task"] in {"classification", "regression"}


def test_metrics_are_served_from_training_artifacts(client):
    response = client.get("/api/models/metrics")
    assert response.status_code == 200
    payload = response.json()
    assert "selection_policy" in payload
    assert payload["datasets"]
    crop = payload["models"]["crop"]
    assert 0.0 <= crop["test"]["macro_f1"] <= 1.0
    yield_metrics = payload["models"]["yield"]["test"]
    assert yield_metrics["n"] > 0
    assert yield_metrics["r2"] <= 1.0


def test_evaluation_plots_are_available_and_traversal_is_blocked(client):
    response = client.get("/api/models/plots/crop_confusion_matrix.png")
    assert response.status_code == 200
    assert response.headers["content-type"] == "image/png"
    blocked = client.get("/api/models/plots/..%2F..%2FREADME.md")
    assert blocked.status_code == 404


def test_unknown_route_returns_json_404(client):
    response = client.get("/api/does-not-exist")
    assert response.status_code == 404
    assert response.json()["error"] == "not_found"
