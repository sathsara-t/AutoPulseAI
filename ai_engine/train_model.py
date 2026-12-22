"""Train scikit-learn models and persist artifacts plus evaluation metrics."""

from __future__ import annotations

import json
import os
import tempfile
from pathlib import Path

import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import train_test_split
from sklearn.multioutput import MultiOutputClassifier

from ai_engine.generate_dataset import CATEGORY_COLUMNS, FEATURE_COLUMNS, DATA_PATH as BUNDLED_DATA_PATH, write_dataset

ROOT = Path(__file__).resolve().parent
BUNDLED_ARTIFACTS = ROOT / "artifacts"
BUNDLED_MODEL_PATH = BUNDLED_ARTIFACTS / "model.joblib"
BUNDLED_METRICS_PATH = BUNDLED_ARTIFACTS / "metrics.json"

ARTIFACTS = BUNDLED_ARTIFACTS
MODEL_PATH = BUNDLED_MODEL_PATH
METRICS_PATH = BUNDLED_METRICS_PATH
DATA_PATH = BUNDLED_DATA_PATH


def _can_write(directory: Path) -> bool:
    try:
        directory.mkdir(parents=True, exist_ok=True)
        probe = directory / ".write_test"
        probe.write_text("ok", encoding="utf-8")
        probe.unlink()
        return True
    except OSError:
        return False


def _use_paths(artifacts: Path, data_path: Path) -> None:
    global ARTIFACTS, MODEL_PATH, METRICS_PATH, DATA_PATH
    ARTIFACTS = artifacts
    MODEL_PATH = artifacts / "model.joblib"
    METRICS_PATH = artifacts / "metrics.json"
    DATA_PATH = data_path


def _runtime_root() -> Path:
    configured = os.getenv("AUTOPULSE_AI_DIR")
    if configured:
        return Path(configured)
    return Path(tempfile.gettempdir()) / "autopulse-ai"


def _ready(model_path: Path, metrics_path: Path, data_path: Path) -> bool:
    if not (model_path.exists() and metrics_path.exists() and data_path.exists()):
        return False
    frame_columns = set(pd.read_csv(data_path, nrows=1).columns)
    if not set(CATEGORY_COLUMNS).issubset(frame_columns):
        return False
    try:
        bundle = joblib.load(model_path)
    except Exception:
        return False
    return bundle.get("category_names") == CATEGORY_COLUMNS


def train(n_rows: int = 1000) -> dict[str, object]:
    if not DATA_PATH.exists():
        write_dataset(path=DATA_PATH, n=n_rows)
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
    if _ready(BUNDLED_MODEL_PATH, BUNDLED_METRICS_PATH, BUNDLED_DATA_PATH):
        _use_paths(BUNDLED_ARTIFACTS, BUNDLED_DATA_PATH)
        return json.loads(BUNDLED_METRICS_PATH.read_text(encoding="utf-8"))

    runtime_artifacts = ARTIFACTS
    runtime_data = DATA_PATH
    if _ready(runtime_artifacts / "model.joblib", runtime_artifacts / "metrics.json", runtime_data):
        return json.loads((runtime_artifacts / "metrics.json").read_text(encoding="utf-8"))

    if _can_write(ROOT):
        _use_paths(BUNDLED_ARTIFACTS, BUNDLED_DATA_PATH)
    else:
        runtime_root = _runtime_root()
        _use_paths(runtime_root / "artifacts", runtime_root / "data" / "maintenance_dataset.csv")

    if _ready(MODEL_PATH, METRICS_PATH, DATA_PATH):
        return json.loads(METRICS_PATH.read_text(encoding="utf-8"))

    write_dataset(path=DATA_PATH)
    return train()


if __name__ == "__main__":
    result = train()
    print(json.dumps(result, indent=2))
