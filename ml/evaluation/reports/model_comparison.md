# AgriNova model comparison

Generated from the actual training runs on 2026-12-07T08:32:09+00:00.

| Model | Algorithm | Selected by | Test metric | Test value |
| --- | --- | --- | --- | ---: |
| Crop recommendation | `random_forest` | validation | Macro-F1 | 0.9939 |
| Crop yield prediction | `xgboost` | validation | R² | 0.9336 |
| Fertilizer recommendation | `random_forest` | validation | Macro-F1 | 0.7659 |
| Irrigation need prediction | `random_forest` | validation | Macro-F1 | 0.9848 |

## Validation and test details

| Model | Validation | Test | Test n |
| --- | --- | --- | ---: |
| Crop recommendation | macro-F1 1.0000, accuracy 1.0000 | macro-F1 0.9939, accuracy 0.9939 | 330 |
| Crop yield prediction | R² 0.8733, RMSE 4.585 | R² 0.9336, RMSE 3.185, MAE 0.887 | 968 |
| Fertilizer recommendation | macro-F1 0.7894, accuracy 0.8907 | macro-F1 0.7659, accuracy 0.8727 | 1500 |
| Irrigation need prediction | macro-F1 0.9816, accuracy 0.9960 | macro-F1 0.9848, accuracy 0.9960 | 1500 |

The crop, fertilizer and irrigation test sets are stratified 15% holdouts. The yield test set is the 2019 year after training on ≤2017 and validating on 2018. No test row was used to select hyperparameters or algorithms.

## Artifacts

- `ml/evaluation/plots/crop_model_comparison.png` — Crop model comparison (validation macro-F1)
- `ml/evaluation/plots/crop_confusion_matrix.png` — Crop test confusion matrix
- `ml/evaluation/plots/crop_shap_importance.png` — Crop SHAP feature importance
- `ml/evaluation/plots/yield_model_comparison.png` — Yield model comparison (validation RMSE)
- `ml/evaluation/plots/yield_predicted_vs_actual.png` — Yield predicted vs actual (2019 holdout)
- `ml/evaluation/plots/yield_shap_importance.png` — Yield SHAP feature importance
- `ml/evaluation/plots/fertilizer_model_comparison.png` — Fertilizer model comparison (validation macro-F1)
- `ml/evaluation/plots/fertilizer_confusion_matrix.png` — Fertilizer test confusion matrix
- `ml/evaluation/plots/fertilizer_feature_importance.png` — Fertilizer feature importance
- `ml/evaluation/plots/irrigation_model_comparison.png` — Irrigation model comparison (validation macro-F1)
- `ml/evaluation/plots/irrigation_confusion_matrix.png` — Irrigation test confusion matrix
- `ml/evaluation/plots/irrigation_feature_importance.png` — Irrigation feature importance
