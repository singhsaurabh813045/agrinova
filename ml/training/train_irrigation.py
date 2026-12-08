"""Train and evaluate the irrigation-need classifier.

Class imbalance is material: the public benchmark has 5,864 Low, 3,800 Medium
and only 336 High examples. Balanced sample weights are applied during training
and macro-F1 is the selection metric. The test set is used once.
"""

from __future__ import annotations

import logging

import numpy as np
from sklearn.base import clone
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder
from sklearn.utils.class_weight import compute_sample_weight

from ml.preprocessing.common import (
    RANDOM_STATE,
    SAVED_MODEL_DIR,
    dataset_record,
    ensure_native_libs,
    environment_manifest,
    set_seed,
    utc_now,
)
from ml.preprocessing.irrigation import (
    DATASET_FILE,
    IRRIGATION_ACTIONS,
    MODEL_FEATURES,
    build_preprocessor,
    load_irrigation_data,
    make_irrigation_frame,
    pretty_transformed_feature,
    valid_irrigation_options,
)
from ml.training.utils import (
    classifier_metrics,
    save_confusion_matrix,
    save_feature_importance,
    save_model_bundle,
    save_model_comparison,
    write_training_report,
)

ensure_native_libs()
from xgboost import XGBClassifier  # noqa: E402

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
logger = logging.getLogger(__name__)

MODEL_KEY = "irrigation"
TITLE = "Irrigation need prediction"
SOURCE = "https://www.kaggle.com/datasets/gauravduttaiiitb/irrigation-water-requirement"
LICENCE = "CC0"


def candidate_models() -> dict[str, tuple[Pipeline, dict]]:
    return {
        "logistic_regression": (
            Pipeline(
                [
                    ("preprocessor", build_preprocessor(scale_numeric=True)),
                    (
                        "model",
                        LogisticRegression(
                            max_iter=5000,
                            class_weight="balanced",
                            random_state=RANDOM_STATE,
                        ),
                    ),
                ]
            ),
            {"model__C": [0.1, 1.0, 10.0]},
        ),
        "random_forest": (
            Pipeline(
                [
                    ("preprocessor", build_preprocessor(scale_numeric=False)),
                    (
                        "model",
                        RandomForestClassifier(
                            n_estimators=350,
                            class_weight="balanced_subsample",
                            random_state=RANDOM_STATE,
                            n_jobs=1,
                        ),
                    ),
                ]
            ),
            {
                "model__max_depth": [None, 16, 24],
                "model__min_samples_leaf": [1, 2, 4],
                "model__max_features": ["sqrt", None],
            },
        ),
        "xgboost": (
            Pipeline(
                [
                    ("preprocessor", build_preprocessor(scale_numeric=False)),
                    (
                        "model",
                        XGBClassifier(
                            objective="multi:softprob",
                            eval_metric="mlogloss",
                            tree_method="hist",
                            n_jobs=1,
                            random_state=RANDOM_STATE,
                        ),
                    ),
                ]
            ),
            {
                "model__n_estimators": [250, 450],
                "model__max_depth": [4, 6],
                "model__learning_rate": [0.05, 0.1],
                "model__subsample": [0.85, 1.0],
            },
        ),
    }


def feature_importance(pipeline) -> list[dict]:
    model = pipeline.named_steps["model"]
    names = [str(name) for name in pipeline.named_steps["preprocessor"].get_feature_names_out()]
    if hasattr(model, "feature_importances_"):
        values = np.asarray(model.feature_importances_, dtype=float)
    elif hasattr(model, "coef_"):
        values = np.abs(np.asarray(model.coef_)).mean(axis=0)
    else:
        return []
    order = np.argsort(values)[::-1][:20]
    return [
        {
            "feature": names[index],
            "display_name": pretty_transformed_feature(names[index]),
            "importance": float(values[index]),
        }
        for index in order
    ]


def run() -> dict:
    set_seed()
    logger.info("Loading irrigation dataset")
    raw = load_irrigation_data()
    X, y_text = make_irrigation_frame()
    distribution = y_text.value_counts().to_dict()
    logger.info("Rows=%d class distribution=%s", len(X), distribution)

    X_train_val, X_test, y_train_val, y_test_text = train_test_split(
        X,
        y_text,
        test_size=0.15,
        stratify=y_text,
        random_state=RANDOM_STATE,
    )
    X_train, X_val, y_train_text, y_val_text = train_test_split(
        X_train_val,
        y_train_val,
        test_size=0.15 / 0.85,
        stratify=y_train_val,
        random_state=RANDOM_STATE,
    )

    encoder = LabelEncoder().fit(y_train_text)
    y_train = encoder.transform(y_train_text)
    y_val = encoder.transform(y_val_text)
    y_test = encoder.transform(y_test_text)
    classes = encoder.classes_.tolist()
    train_weights = compute_sample_weight("balanced", y_train)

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
        search.fit(X_train, y_train, model__sample_weight=train_weights)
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
            "high_class_recall": float(validation_metrics["classification_report"].get("High", {}).get("recall", 0.0)),
            "best_params": search.best_params_,
        }
        candidate_rows.append(row)
        fitted[name] = search.best_estimator_
        logger.info(
            "  %s CV macro-F1=%.4f validation macro-F1=%.4f accuracy=%.4f High recall=%.3f",
            name,
            row["cv_macro_f1"],
            row["validation_macro_f1"],
            row["validation_accuracy"],
            row["high_class_recall"],
        )

    selected = max(candidate_rows, key=lambda row: (row["validation_macro_f1"], row["validation_accuracy"]))
    selected_name = selected["name"]
    logger.info("Selected model: %s", selected_name)

    final_weights = compute_sample_weight("balanced", encoder.transform(y_train_val))
    final_model = clone(fitted[selected_name]).fit(
        X_train_val,
        encoder.transform(y_train_val),
        model__sample_weight=final_weights,
    )
    test_predictions = final_model.predict(X_test)
    test_metrics = classifier_metrics(
        encoder.inverse_transform(y_test),
        encoder.inverse_transform(test_predictions),
        classes,
    )
    matrix = save_confusion_matrix(
        encoder.inverse_transform(y_test),
        encoder.inverse_transform(test_predictions),
        classes,
        "irrigation_confusion_matrix.png",
        f"Irrigation need — test confusion matrix ({selected_name})",
    )
    save_model_comparison(
        candidate_rows,
        "validation_macro_f1",
        "irrigation_model_comparison.png",
        "Irrigation model comparison — validation macro-F1",
    )
    importance = feature_importance(final_model)
    if importance:
        save_feature_importance(
            [row["display_name"] for row in importance],
            np.array([row["importance"] for row in importance]),
            "irrigation_feature_importance.png",
            "Irrigation model — feature importance",
        )

    trained_at = utc_now()
    version = f"irrigation-{selected_name.replace('_', '-')}-{trained_at[:10].replace('-', '')}"
    metadata = {
        "model_key": MODEL_KEY,
        "display_name": TITLE,
        "algorithm": selected_name,
        "version": version,
        "trained_at": trained_at,
        "dataset": dataset_record(DATASET_FILE, SOURCE, LICENCE, "Low / Medium / High"),
        "features": MODEL_FEATURES,
        "feature_display": {name: pretty_transformed_feature(name) for name in MODEL_FEATURES},
        "classes": classes,
        "class_distribution": {str(key): int(value) for key, value in distribution.items()},
        "n_train": int(len(X_train)),
        "n_validation": int(len(X_val)),
        "n_test": int(len(X_test)),
        "selection_metric": "validation_macro_f1",
        "best_params": selected["best_params"],
        "cv_macro_f1": selected["cv_macro_f1"],
        "validation_metrics": classifier_metrics(
            encoder.inverse_transform(y_val),
            encoder.inverse_transform(fitted[selected_name].predict(X_val)),
            classes,
        ),
        "test_metrics": test_metrics,
        "feature_importance": importance,
        "irrigation_actions": IRRIGATION_ACTIONS,
        "options": valid_irrigation_options(raw),
        "limitations": [
            "The public dataset appears to be simulated; it is not ground-truth field data.",
            "The output is a Low / Medium / High scheduling class, not a litre or millimetre prescription.",
            "The rare High class has only 336 examples, so its recall is reported separately.",
            "Local evapotranspiration, root-zone moisture, rainfall and soil texture must be checked before irrigating.",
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
        "validation": metadata["validation_metrics"],
        "test": test_metrics,
        "test_confusion_matrix": matrix,
        "classes": classes,
        "feature_importance": importance,
        "class_distribution": metadata["class_distribution"],
    }

    save_model_bundle(MODEL_KEY, final_model, encoder, metadata, metrics)
    write_training_report(MODEL_KEY, TITLE, metadata, metrics)

    preview = X_test.copy()
    preview["actual"] = encoder.inverse_transform(y_test)
    preview["predicted"] = encoder.inverse_transform(test_predictions)
    preview.head(50).to_csv(SAVED_MODEL_DIR / "irrigation_test_preview.csv", index=False)

    logger.info(
        "Final test: accuracy=%.4f macro-F1=%.4f weighted-F1=%.4f High recall=%.3f",
        test_metrics["accuracy"],
        test_metrics["macro_f1"],
        test_metrics["weighted_f1"],
        test_metrics["classification_report"].get("High", {}).get("recall", 0.0),
    )
    logger.info("Artifacts written to %s", SAVED_MODEL_DIR)
    return metrics


if __name__ == "__main__":
    run()
