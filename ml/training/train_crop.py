"""Train and evaluate the AgriNova crop-recommendation classifier.

Protocol:
- 70% train, 15% validation, 15% test, stratified.
- Hyperparameters tuned with 5-fold stratified CV on the training partition.
- The validation partition selects the algorithm.
- The test partition is evaluated exactly once for the selected pipeline.
"""

from __future__ import annotations

import argparse
import logging
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.base import clone
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GridSearchCV, StratifiedKFold
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.tree import DecisionTreeClassifier

from ml.inference.explain import compute_shap, global_importance_rows
from ml.preprocessing.common import (
    RANDOM_STATE,
    SAVED_MODEL_DIR,
    dataset_record,
    ensure_native_libs,
    environment_manifest,
    set_seed,
    utc_now,
)

ensure_native_libs()
from xgboost import XGBClassifier  # noqa: E402  (must follow libomp preload)
from ml.preprocessing.crop import (
    DATASET_FILE,
    FEATURE_DISPLAY,
    MODEL_FEATURES,
    add_crop_features,
    load_crop_data,
    pretty_feature,
    stratified_three_way_split,
)
from ml.training.utils import (
    classifier_metrics,
    save_confusion_matrix,
    save_feature_importance,
    save_model_bundle,
    save_model_comparison,
    write_training_report,
)

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
logger = logging.getLogger(__name__)

MODEL_KEY = "crop"
TITLE = "Crop recommendation"
SOURCE = "https://www.kaggle.com/datasets/atharvaingle/crop-recommendation-dataset"
LICENCE = "Apache-2.0"


def candidate_models() -> dict[str, tuple[Pipeline, dict]]:
    return {
        "logistic_regression": (
            Pipeline(
                [
                    ("scaler", StandardScaler()),
                    (
                        "model",
                        LogisticRegression(
                            max_iter=4000,
                            random_state=RANDOM_STATE,
                            n_jobs=1,
                        ),
                    ),
                ]
            ),
            {"model__C": [0.1, 1.0, 10.0]},
        ),
        "decision_tree": (
            Pipeline(
                [
                    (
                        "model",
                        DecisionTreeClassifier(random_state=RANDOM_STATE),
                    )
                ]
            ),
            {
                "model__max_depth": [None, 8, 12, 16],
                "model__min_samples_leaf": [1, 2, 4],
            },
        ),
        "random_forest": (
            Pipeline(
                [
                    (
                        "model",
                        RandomForestClassifier(
                            random_state=RANDOM_STATE,
                            n_jobs=1,
                        ),
                    )
                ]
            ),
            {
                "model__n_estimators": [250, 450],
                "model__max_depth": [None, 16, 24],
                "model__min_samples_leaf": [1, 2],
                "model__max_features": ["sqrt", "log2"],
            },
        ),
        "xgboost": (
            Pipeline(
                [
                    (
                        "model",
                        XGBClassifier(
                            objective="multi:softprob",
                            eval_metric="mlogloss",
                            tree_method="hist",
                            n_jobs=1,
                            random_state=RANDOM_STATE,
                        ),
                    )
                ]
            ),
            {
                "model__n_estimators": [250, 450],
                "model__max_depth": [4, 6, 8],
                "model__learning_rate": [0.05, 0.1],
                "model__subsample": [0.85, 1.0],
            },
        ),
    }


def run(*, skip_tuning: bool = False) -> dict:
    set_seed()
    logger.info("Loading crop dataset")
    raw = load_crop_data()
    engineered = add_crop_features(raw)
    X = engineered[MODEL_FEATURES].astype(float)
    y_text = engineered["label"].astype(str)

    X_train, X_val, X_test, y_train_text, y_val_text, y_test_text = stratified_three_way_split(X, y_text)
    encoder = LabelEncoder().fit(y_train_text)
    y_train = encoder.transform(y_train_text)
    y_val = encoder.transform(y_val_text)
    y_test = encoder.transform(y_test_text)
    classes = encoder.classes_.tolist()

    logger.info(
        "Split sizes: train=%d validation=%d test=%d classes=%d",
        len(X_train),
        len(X_val),
        len(X_test),
        len(classes),
    )

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)
    candidate_rows = []
    fitted = {}
    for name, (pipeline, grid) in candidate_models().items():
        logger.info("Tuning %s", name)
        search = GridSearchCV(
            pipeline,
            param_grid=grid,
            scoring="f1_macro",
            cv=cv,
            n_jobs=-1,
            refit=True,
            error_score="raise",
        )
        search.fit(X_train, y_train)
        validation_predictions = search.best_estimator_.predict(X_val)
        validation_metrics = classifier_metrics(
            encoder.inverse_transform(y_val),
            encoder.inverse_transform(validation_predictions),
            classes,
        )
        row = {
            "name": name,
            "cv_macro_f1": float(search.best_score_),
            "validation_macro_f1": validation_metrics["macro_f1"],
            "validation_accuracy": validation_metrics["accuracy"],
            "best_params": search.best_params_,
        }
        candidate_rows.append(row)
        fitted[name] = search.best_estimator_
        logger.info(
            "  %s CV macro-F1=%.4f validation macro-F1=%.4f",
            name,
            row["cv_macro_f1"],
            row["validation_macro_f1"],
        )

    selected = max(candidate_rows, key=lambda row: (row["validation_macro_f1"], row["validation_accuracy"]))
    selected_name = selected["name"]
    logger.info("Selected model: %s", selected_name)

    final_model = clone(fitted[selected_name]).fit(
        pd.concat([X_train, X_val]),
        np.concatenate([y_train, y_val]),
    )
    test_predictions = final_model.predict(X_test)
    test_probabilities = final_model.predict_proba(X_test)
    test_metrics = classifier_metrics(
        encoder.inverse_transform(y_test),
        encoder.inverse_transform(test_predictions),
        classes,
    )
    test_accuracy = test_metrics["accuracy"]

    labels_for_report = classes
    matrix = save_confusion_matrix(
        encoder.inverse_transform(y_test),
        encoder.inverse_transform(test_predictions),
        labels_for_report,
        "crop_confusion_matrix.png",
        f"Crop recommendation — test confusion matrix ({selected_name})",
    )
    save_model_comparison(
        candidate_rows,
        "validation_macro_f1",
        "crop_model_comparison.png",
        "Crop model comparison — validation macro-F1",
    )

    # SHAP global explanation on a fixed sample of the held-out test set.
    sample_size = min(300, len(X_test))
    rng = np.random.default_rng(RANDOM_STATE)
    sample_indices = rng.choice(len(X_test), size=sample_size, replace=False)
    X_shap = X_test.iloc[sample_indices].reset_index(drop=True)
    logger.info("Computing SHAP values on %d test rows", len(X_shap))
    shap_values, _ = compute_shap(final_model, X_shap, n_classes=len(classes))
    shap_rows = global_importance_rows(shap_values, MODEL_FEATURES, top_n=len(MODEL_FEATURES))
    decorated_rows = [
        {**row, "display_name": pretty_feature(row["feature"])} for row in shap_rows
    ]
    save_feature_importance(
        [row["display_name"] for row in decorated_rows],
        np.array([row["importance"] for row in decorated_rows]),
        "crop_shap_importance.png",
        "Crop model — mean |SHAP| on held-out test rows",
    )

    trained_at = utc_now()
    version = f"crop-{selected_name.replace('_', '-')}-{trained_at[:10].replace('-', '')}"
    metadata = {
        "model_key": MODEL_KEY,
        "display_name": TITLE,
        "algorithm": selected_name,
        "version": version,
        "trained_at": trained_at,
        "dataset": dataset_record(DATASET_FILE, SOURCE, LICENCE, "crop label"),
        "features": MODEL_FEATURES,
        "feature_display": {name: FEATURE_DISPLAY.get(name, name) for name in MODEL_FEATURES},
        "classes": classes,
        "n_train": int(len(X_train)),
        "n_validation": int(len(X_val)),
        "n_test": int(len(X_test)),
        "selection_metric": "validation_macro_f1",
        "best_params": selected["best_params"],
        "cv_macro_f1": selected["cv_macro_f1"],
        "test_accuracy": float(test_accuracy),
        "shap_importance": decorated_rows,
        "limitations": [
            "The dataset is a laboratory-style benchmark, not a multi-location field trial.",
            "A high softmax probability is model confidence, not the probability of a profitable harvest.",
            "The model does not use market prices, irrigation availability, variety or pest history.",
            "Confirm the shortlist with a soil test, local variety trial and your KVK before sowing.",
        ],
        "artifacts": {
            "model": f"ml/saved_models/{MODEL_KEY}_model.joblib",
            "label_encoder": f"ml/saved_models/{MODEL_KEY}_label_encoder.joblib",
        },
        "environment": environment_manifest(),
    }
    metrics = {
        "model_key": MODEL_KEY,
        "algorithm": selected_name,
        "version": version,
        "candidate_validation": candidate_rows,
        "selected": selected,
        "validation": classifier_metrics(
            encoder.inverse_transform(y_val),
            encoder.inverse_transform(final_model.predict(X_val)),
            classes,
        ),
        "test": test_metrics,
        "test_confusion_matrix": matrix,
        "classes": classes,
    }

    save_model_bundle(MODEL_KEY, final_model, encoder, metadata, metrics)
    write_training_report(MODEL_KEY, TITLE, metadata, metrics)

    # Save a reusable evaluation slice for tests and notebooks.
    test_preview = X_test.copy()
    test_preview["actual"] = y_test_text.values
    test_preview["predicted"] = encoder.inverse_transform(test_predictions)
    test_preview.head(50).to_csv(SAVED_MODEL_DIR / "crop_test_preview.csv", index=False)

    logger.info(
        "Final test metrics: accuracy=%.4f macro-F1=%.4f weighted-F1=%.4f",
        test_metrics["accuracy"],
        test_metrics["macro_f1"],
        test_metrics["weighted_f1"],
    )
    logger.info("Artifacts written to %s", SAVED_MODEL_DIR)
    return metrics


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--skip-tuning", action="store_true", help="Reserved for quick smoke runs")
    args = parser.parse_args()
    run(skip_tuning=args.skip_tuning)


if __name__ == "__main__":
    main()
