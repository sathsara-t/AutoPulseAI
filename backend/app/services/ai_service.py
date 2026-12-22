"""Bridge between FastAPI and the hybrid recommendation engine."""

from __future__ import annotations

import sys
from datetime import date
from pathlib import Path
from typing import Any

from app.database import Store
from app.models import AIRecommendation, ServicePackage, Vehicle
from app.services.notification_service import create_notification

ROOT = Path(__file__).resolve().parents[3]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from ai_engine.recommender import load_metrics, months_between, recommend  # noqa: E402


def package_to_dict(package: ServicePackage) -> dict[str, Any]:
    return {
        "id": package.id,
        "name": package.name,
        "category": package.category,
        "description": package.description,
        "base_price": float(package.base_price),
        "duration_mins": package.duration_mins,
        "recommended_interval_km": package.recommended_interval_km,
        "included_items": package.included_items or [],
    }


def vehicle_payload(vehicle: Vehicle) -> dict[str, Any]:
    last_mileage = vehicle.last_service_mileage_km or 0
    km_since = max(0, vehicle.current_mileage_km - last_mileage)
    return {
        "make": vehicle.make,
        "model": vehicle.model,
        "year": vehicle.year,
        "current_mileage_km": vehicle.current_mileage_km,
        "km_since_last_service": km_since,
        "months_since_last_service": months_between(vehicle.last_service_date),
        "driving_habit": vehicle.driving_habit,
        "service_history_notes": vehicle.service_history_notes or "",
        "last_service_date": vehicle.last_service_date.isoformat() if vehicle.last_service_date else None,
    }


def generate_and_store(
    db: Store,
    vehicle: Vehicle,
    *,
    notify: bool = False,
) -> tuple[AIRecommendation, dict[str, Any]]:
    packages = [package_to_dict(pkg) for pkg in db.find(ServicePackage, sort=[("id", 1)])]
    result = recommend(vehicle_payload(vehicle), packages)
    result["input_factors"] = vehicle_payload(vehicle)
    record = AIRecommendation(
        vehicle_id=vehicle.id,
        mileage_at_request=result["mileage_at_request"],
        predicted_urgency=result["predicted_urgency"],
        confidence_score=result["confidence_score"],
        recommended_package_ids=result["recommended_package_ids"],
        predictive_alerts=result["predictive_alerts"],
        explanation_text=result["explanation_text"],
        engine_used=result["engine_used"],
    )
    db.insert(record)

    if notify and result["predictive_alerts"]:
        top = result["predictive_alerts"][0]
        create_notification(
            db,
            user_id=vehicle.user_id,
            booking_id=None,
            ntype="predictive_alert",
            title="Predictive maintenance alert",
            message=str(top.get("message") or result["explanation_text"]),
        )
    return record, result


def metrics_payload(ai_provider: str) -> dict[str, Any]:
    metrics = load_metrics()
    return {
        "accuracy": metrics.get("accuracy", 0.0),
        "f1_score": metrics.get("f1_score", 0.0),
        "feature_importances": metrics.get("feature_importances", {}),
        "category_accuracy": metrics.get("category_accuracy"),
        "model_type": metrics.get("model_type"),
        "classes": metrics.get("classes", []),
        "ai_provider": ai_provider,
        "engine_available": True,
    }


def today() -> date:
    return date.today()
