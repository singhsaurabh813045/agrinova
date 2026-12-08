"""Train and evaluate the AgriNova yield regression model.

Protocol:
- chronological train ≤2017, validation 2018, test 2019;
- 2020 is excluded because the cleaned dataset has only 37 rows for it;
- hyperparameters are tuned with GroupKFold grouped by year on the training
  partition, so a year cannot appear in both fit and validation folds;
- test 2019 is evaluated once for the selected model.
"""

from __future__ import annotations

import argparse
import logging

import numpy as np
import pandas as pd
from sklearn.base import clone
from sklearn.compose import TransformedTargetRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import GridSearchCV, GroupKFold
from sklearn.pipeline import Pipeline

from ml.inference.explain import compute_shap, global_importance_rows
from ml.preprocessing.common import (
    RANDOM_STATE,
    SAVED_MODEL_DIR,
    dataset_record,
    ensure_native_libs,
    environment_manifest,
    set_seed,
    utc_now,
    write_json,
)
from ml.preprocessing.yield_data import (
    DATASET_FILE,
    MODEL_FEATURES,
    build_preprocessor,
    load_yield_data,
    make_yield_frame,
    pretty_transformed_feature,
    temporal_split,
    valid_yield_options,
)
from ml.training.utils import (
    regression_metrics,
    save_feature_importance,
    save_model_bundle,
    save_model_comparison,
    save_regression_plot,
    write_training_report,
)

ensure_native_libs()
from xgboost import XGBRegressor  # noqa: E402

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
logger = logging.getLogger(__name__)

MODEL_KEY = "yield"
TITLE = "Crop yield prediction"
SOURCE = "https://www.kaggle.com/datasets/akshatgupta7/crop-yield-in-indian-states-dataset"
LICENCE = "CC BY-SA 4.0"


def candidate_models() -> dict[str, tuple[Pipeline, dict]]:
    return {
        "linear_regression": (
            Pipeline(
                [
                    ("preprocessor", build_preprocessor(scale_numeric=True)),
                    ("model", LinearRegression()),
                ]
            ),
            {},
        ),
        "random_forest": (
            Pipeline(
                [
                    ("preprocessor", build_preprocessor(scale_numeric=False)),
                    (
                        "model",
                        RandomForestRegressor(
                            random_state=RANDOM_STATE,
                            n_jobs=1,
                        ),
                    ),
                ]
            ),
            {
                "model__n_estimators": [250, 450],
                "model__max_depth": [None, 20],
                "model__min_samples_leaf": [1, 3],
                "model__max_features": [0.5, 1.0],
            },
        ),
        "xgboost": (
            Pipeline(
                [
                    ("preprocessor", build_preprocessor(scale_numeric=False)),
                    (
                        "model",
                        XGBRegressor(
                            objective="reg:squarederror",
                            eval_metric="rmse",
                            tree_method="hist",
                            n_jobs=1,
                            random_state=RANDOM_STATE,
                        ),
                    ),
                ]
            ),
            {
                "model__n_estimators": [350, 650],
                "model__max_depth": [4, 6, 8],
                "model__learning_rate": [0.03, 0.07],
                "model__subsample": [0.85, 1.0],
            },
        ),
    }


def run() -> dict:
    set_seed()
    logger.info("Loading and cleaning yield dataset")
    cleaned, cleaning_report = load_yield_data()
    X, y, engineered = make_yield_frame(cleaned)
    train, validation, test = temporal_split(engineered)
    logger.info(
        "Cleaned rows=%d | train=%d (%s–%s) validation=%d (%s) test=%d (%s)",
        len(cleaned),
        len(train),
        int(train.Crop_Year.min()),
        int(train.Crop_Year.max()),
        len(validation),
        sorted(validation.Crop_Year.unique().tolist()),
        len(test),
        sorted(test.Crop_Year.unique().tolist()),
    )

    X_train = train[MODEL_FEATURES]
    y_train = train["Yield"].astype(float)
    y_train_log = np.log1p(y_train)
    X_val = validation[MODEL_FEATURES]
    y_val = validation["Yield"].astype(float)
    X_test = test[MODEL_FEATURES]
    y_test = test["Yield"].astype(float)

    groups = train["Crop_Year"].astype(int)
    cv = GroupKFold(n_splits=min(5, groups.nunique()))

    candidate_rows = []
    fitted = {}
    for name, (pipeline, grid) in candidate_models().items():
        logger.info("Tuning %s", name)
        # The target transform is inside the searched estimator so the CV
        # metric is computed on the log scale, then inverted for the report.
        estimator = TransformedTargetRegressor(
            regressor=pipeline,
            func=np.log1p,
            inverse_func=np.expm1,
        )
        search = GridSearchCV(
            estimator,
            param_grid={f"regressor__{key}": value for key, value in grid.items()},
            scoring="neg_root_mean_squared_error",
            cv=cv,
            n_jobs=-1,
            refit=True,
            error_score="raise",
        )
        search.fit(X_train, y_train, groups=groups)
        validation_predictions = search.best_estimator_.predict(X_val)
        validation_metrics = regression_metrics(y_val, validation_predictions)
        row = {
            "name": name,
            "cv_rmse_log": float(-search.best_score_),
            "validation_mae": validation_metrics["mae"],
            "validation_rmse": validation_metrics["rmse"],
            "validation_r2": validation_metrics["r2"],
            "best_params": search.best_params_,
        }
        candidate_rows.append(row)
        fitted[name] = search.best_estimator_
        logger.info(
            "  %s CV RMSE(log)=%.4f validation RMSE=%.3f MAE=%.3f R2=%.3f",
            name,
            row["cv_rmse_log"],
            row["validation_rmse"],
            row["validation_mae"],
            row["validation_r2"],
        )

    selected = min(candidate_rows, key=lambda row: row["validation_rmse"])
    selected_name = selected["name"]
    logger.info("Selected model: %s", selected_name)

    # Validation metrics and the empirical interval come from the model fitted
    # on the training years only. Refitting on train+validation happens after
    # these numbers are recorded, so the validation report stays out-of-sample.
    selected_estimator = fitted[selected_name]
    validation_predictions = selected_estimator.predict(X_val)
    validation_metrics = regression_metrics(y_val, validation_predictions)
    validation_residuals_log = np.log1p(y_val.to_numpy()) - np.log1p(validation_predictions)
    interval_low = float(np.quantile(validation_residuals_log, 0.05))
    interval_high = float(np.quantile(validation_residuals_log, 0.95))

    final_model = clone(fitted[selected_name]).fit(
        pd.concat([X_train, X_val]),
        pd.concat([y_train, y_val]),
    )
    test_predictions = final_model.predict(X_test)
    test_metrics = regression_metrics(y_test, test_predictions)
    test_metrics_log = regression_metrics(np.log1p(y_test), np.log1p(test_predictions))

    save_model_comparison(
        candidate_rows,
        "validation_rmse",
        "yield_model_comparison.png",
        "Yield model comparison — validation RMSE (lower is better)",
    )
    save_regression_plot(
        y_test,
        test_predictions,
        "yield_predicted_vs_actual.png",
        f"Yield prediction — 2019 holdout ({selected_name})",
        clip=(0, 80),
    )

    # SHAP on a fixed sample from the 2019 holdout. The preprocessor expands
    # categorical variables into one-hot columns; names are mapped for display.
    sample_size = min(250, len(X_test))
    rng = np.random.default_rng(RANDOM_STATE)
    sample_indices = rng.choice(len(X_test), size=sample_size, replace=False)
    X_shap = X_test.iloc[sample_indices].reset_index(drop=True)
    logger.info("Computing SHAP values on %d test rows", len(X_shap))
    shap_values, _ = compute_shap(final_model.regressor_, X_shap) if hasattr(final_model, "regressor_") else compute_shap(final_model, X_shap)
    preprocessor = final_model.regressor_.named_steps["preprocessor"] if hasattr(final_model, "regressor_") else final_model.named_steps["preprocessor"]
    transformed_names = [str(name) for name in preprocessor.get_feature_names_out()]
    shap_rows = global_importance_rows(shap_values, transformed_names, top_n=20)
    decorated_rows = [
        {**row, "display_name": pretty_transformed_feature(row["feature"])} for row in shap_rows
    ]
    save_feature_importance(
        [row["display_name"] for row in decorated_rows],
        np.array([row["importance"] for row in decorated_rows]),
        "yield_shap_importance.png",
        "Yield model — mean |SHAP| on 2019 holdout rows",
    )

    trained_at = utc_now()
    version = f"yield-{selected_name.replace('_', '-')}-{trained_at[:10].replace('-', '')}"
    metadata = {
        "model_key": MODEL_KEY,
        "display_name": TITLE,
        "algorithm": selected_name,
        "version": version,
        "trained_at": trained_at,
        "dataset": dataset_record(DATASET_FILE, SOURCE, LICENCE, "dataset-reported yield"),
        "features": MODEL_FEATURES,
        "feature_display": {name: pretty_transformed_feature(name) for name in MODEL_FEATURES},
        "target": "Yield (dataset-reported; mostly tonnes per hectare)",
        "target_transform": "log1p",
        "cleaning": cleaning_report,
        "split": {
            "train": "Crop_Year <= 2017",
            "validation": "Crop_Year == 2018",
            "test": "Crop_Year == 2019",
            "excluded": "Crop_Year == 2020 (37 cleaned rows, incomplete coverage)",
        },
        "n_train": int(len(X_train)),
        "n_validation": int(len(X_val)),
        "n_test": int(len(X_test)),
        "selection_metric": "validation_rmse",
        "best_params": selected["best_params"],
        "cv_rmse_log": selected["cv_rmse_log"],
        "validation_metrics": validation_metrics,
        "test_metrics": test_metrics,
        "test_metrics_log_scale": test_metrics_log,
        "interval_log_residual_5_95": [interval_low, interval_high],
        "interval_method": (
            "Empirical 5th–95th percentile of validation log-residuals; "
            "not a probabilistic guarantee."
        ),
        "shap_importance": decorated_rows,
        "options": valid_yield_options(cleaned),
        "limitations": [
            "The dataset is state-aggregated; it cannot explain within-state or within-farm variation.",
            "The model uses no variety, irrigation method, soil nutrient test, pest pressure or management data.",
            "2019 is the holdout year; 2020 is excluded because only 37 cleaned rows remain.",
            "Yield units are dataset-reported (mostly t/ha); some horticultural crops may use different reporting conventions.",
            "A prediction outside the observed crop/state/year combinations is an extrapolation and is flagged as such.",
        ],
        "artifacts": {"model": f"ml/saved_models/{MODEL_KEY}_model.joblib"},
        "environment": environment_manifest(),
    }
    metrics = {
        "model_key": MODEL_KEY,
        "algorithm": selected_name,
        "version": version,
        "candidate_validation": candidate_rows,
        "selected": selected,
        "validation": validation_metrics,
        "test": test_metrics,
        "test_log_scale": test_metrics_log,
        "cleaning": cleaning_report,
        "interval_log_residual_5_95": [interval_low, interval_high],
    }

    save_model_bundle(MODEL_KEY, final_model, None, metadata, metrics)
    write_training_report(MODEL_KEY, TITLE, metadata, metrics)

    preview = X_test.copy()
    preview["actual_yield"] = y_test.to_numpy()
    preview["predicted_yield"] = test_predictions
    preview.head(100).to_csv(SAVED_MODEL_DIR / "yield_test_preview.csv", index=False)

    logger.info(
        "Final 2019 test: MAE=%.3f RMSE=%.3f R2=%.3f (n=%d)",
        test_metrics["mae"],
        test_metrics["rmse"],
        test_metrics["r2"],
        test_metrics["n"],
    )
    logger.info("Artifacts written to %s", SAVED_MODEL_DIR)
    return metrics


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.parse_args()
    run()


if __name__ == "__main__":
    main()
