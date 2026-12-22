"""Create a realistic synthetic vehicle-maintenance dataset."""

from __future__ import annotations

import csv
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA_PATH = ROOT / "data" / "maintenance_dataset.csv"

FEATURE_COLUMNS = [
    "vehicle_age",
    "current_mileage_km",
    "km_since_last_service",
    "months_since_last_service",
    "driving_habit_code",
]
CATEGORY_COLUMNS = [
    "oil",
    "tuneup",
    "brakes",
    "tires",
    "major",
    "hybrid",
]
DRIVING_HABITS = ("city", "highway", "mixed")
HABIT_CODE = {"highway": 0, "mixed": 1, "city": 2}


def _label_urgency(km_since: int, months_since: int, mileage: int, habit: str, age: int) -> str:
    if habit == "highway" and km_since <= 3500 and months_since <= 4:
        return "low"
    if habit == "city" and mileage >= 60000 and (months_since >= 8 or km_since >= 8000):
        return "high"
    score = 0
    if km_since >= 15000 or months_since >= 18:
        score += 3
    elif km_since >= 9000 or months_since >= 12:
        score += 2
    elif km_since >= 6000 or months_since >= 8:
        score += 1
    if habit == "city":
        score += 1
    if mileage >= 65000:
        score += 1
    if age >= 10:
        score += 1
    if score >= 4:
        return "high"
    if score >= 2:
        return "medium"
    return "low"


def _label_categories(
    km_since: int,
    months_since: int,
    mileage: int,
    habit: str,
    age: int,
) -> dict[str, int]:
    return {
        "oil": int(km_since >= 8000 or months_since >= 10),
        "tuneup": int(km_since >= 15000 or months_since >= 12 or age >= 6),
        "brakes": int((habit == "city" and (km_since >= 8000 or mileage >= 60000)) or km_since >= 14000),
        "tires": int(km_since >= 8000 or mileage >= 40000),
        "major": int(mileage >= 40000 and (km_since >= 9000 or months_since >= 12)),
        "hybrid": int((habit == "city" and mileage >= 60000) or months_since >= 12 or age >= 6),
    }


def generate_rows(n: int = 1000, seed: int = 42) -> list[dict[str, object]]:
    rng = random.Random(seed)
    rows: list[dict[str, object]] = []
    for _ in range(n):
        age = rng.randint(1, 16)
        mileage = rng.randint(4000, 220000)
        km_since = min(mileage, rng.randint(200, 22000))
        months_since = rng.randint(1, 30)
        habit = rng.choice(DRIVING_HABITS)
        urgency = _label_urgency(km_since, months_since, mileage, habit, age)
        if rng.random() < 0.06:
            urgency = rng.choice(("low", "medium", "high"))
        cats = _label_categories(km_since, months_since, mileage, habit, age)
        row: dict[str, object] = {
            "vehicle_age": age,
            "current_mileage_km": mileage,
            "km_since_last_service": km_since,
            "months_since_last_service": months_since,
            "driving_habit": habit,
            "driving_habit_code": HABIT_CODE[habit],
            "urgency": urgency,
        }
        row.update(cats)
        rows.append(row)
    return rows


def write_dataset(path: Path = DATA_PATH, n: int = 1000) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    rows = generate_rows(n=n)
    fieldnames = [
        "vehicle_age",
        "current_mileage_km",
        "km_since_last_service",
        "months_since_last_service",
        "driving_habit",
        "driving_habit_code",
        "urgency",
        *CATEGORY_COLUMNS,
    ]
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)
    return path


if __name__ == "__main__":
    output = write_dataset()
    print(f"Wrote {output}")
