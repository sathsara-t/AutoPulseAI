"""Train scikit-learn models and persist artifacts plus evaluation metrics."""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import train_test_split
from sklearn.multioutput import MultiOutputClassifier

from ai_engine.generate_dataset import CATEGORY_COLUMNS, FEATURE_COLUMNS, DATA_PATH, write_dataset

ROOT = Path(__file__).resolve().parent
ARTIFACTS = ROOT / "artifacts"
MODEL_PATH = ARTIFACTS / "model.joblib"
METRICS_PATH = ARTIFACTS / "metrics.json"


def train(n_rows: int = 1000) -> dict[str, object]:
    if not DATA_PATH.exists():
        write_dataset(n=n_rows)
    frame = pd.read_csv(DATA_PATH)
    features = frame[FEATURE_COLUMNS]
    urgency = frame["urgency"]
    categories = frame[CATEGORY_COLUMNS]

    x_train, x_test, y_train, y_test, c_train, c_test = train_test_split(
        features,
        urgency,
        categories,
        test_size=0.2,
        random_state=42,
        stratify=urgency,
    )

    urgency_model = RandomForestClassifier(
        n_estimators=160,
        max_depth=10,
        min_samples_leaf=2,
        random_state=42,
        class_weight="balanced",
    )
    urgency_model.fit(x_train, y_train)
    urgency_pred = urgency_model.predict(x_test)

    category_model = MultiOutputClassifier(
        RandomForestClassifier(
            n_estimators=120,
            max_depth=8,
            random_state=42,
        )
    )
    category_model.fit(x_train, c_train)
    category_pred = category_model.predict(x_test)

    metrics = {
        "accuracy": round(float(accuracy_score(y_test, urgency_pred)), 4),
        "f1_score": round(float(f1_score(y_test, urgency_pred, average="weighted")), 4),
        "category_accuracy": round(float((category_pred == c_test.to_numpy()).mean()), 4),
        "feature_importances": {
            name: round(float(score), 4)
            for name, score in zip(FEATURE_COLUMNS, urgency_model.feature_importances_, strict=True)
        },
        "classes": list(urgency_model.classes_),
        "n_train": int(len(x_train)),
        "n_test": int(len(x_test)),
        "model_type": "RandomForestClassifier",
    }

    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "urgency_model": urgency_model,
            "category_model": category_model,
            "feature_names": FEATURE_COLUMNS,
            "category_names": CATEGORY_COLUMNS,
        },
        MODEL_PATH,
    )
    METRICS_PATH.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    return metrics


def ensure_trained() -> dict[str, object]:
    if MODEL_PATH.exists() and METRICS_PATH.exists() and DATA_PATH.exists():
        frame_columns = set(pd.read_csv(DATA_PATH, nrows=1).columns)
        if set(CATEGORY_COLUMNS).issubset(frame_columns):
            bundle = joblib.load(MODEL_PATH)
            if bundle.get("category_names") == CATEGORY_COLUMNS:
                return json.loads(METRICS_PATH.read_text(encoding="utf-8"))
    write_dataset()
    return train()


if __name__ == "__main__":
    result = train()
    print(json.dumps(result, indent=2))
