"""Hybrid AI recommendation and model-metrics endpoints."""

from fastapi import APIRouter, Depends, HTTPException

from app.auth import get_current_user
from app.config import get_settings
from app.database import Store, get_db
from app.models import AIRecommendation, ServicePackage, User, Vehicle
from app.schemas import ModelMetricsOut, PackageOut, RecommendationOut
from app.services.ai_service import generate_and_store, metrics_payload

router = APIRouter(prefix="/api/ai", tags=["ai"])
settings = get_settings()


def _to_out(db: Store, record: AIRecommendation, extra: dict | None = None) -> RecommendationOut:
    packages = []
    ids = [int(pid) for pid in (record.recommended_package_ids or [])]
    if ids:
        found = db.find(ServicePackage, {"_id": {"$in": ids}})
        by_id = {pkg.id: pkg for pkg in found}
        packages = [PackageOut.model_validate(by_id[pid]) for pid in ids if pid in by_id]
    payload = RecommendationOut.model_validate(record)
    payload.recommended_packages = packages
    if extra:
        payload.feature_weights = extra.get("feature_weights", {})
        payload.service_categories = extra.get("service_categories", [])
        payload.input_factors = extra.get("input_factors", {})
    return payload


@router.post("/recommend/{vehicle_id}", response_model=RecommendationOut)
def recommend_for_vehicle(
    vehicle_id: int,
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> RecommendationOut:
    vehicle = db.get(Vehicle, vehicle_id)
    if vehicle is None:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    if user.role != "admin" and vehicle.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not allowed to analyze this vehicle")
    record, result = generate_and_store(db, vehicle, notify=False)
    return _to_out(db, record, result)


@router.get("/recommendations/{vehicle_id}", response_model=list[RecommendationOut])
def list_recommendations(
    vehicle_id: int,
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> list[RecommendationOut]:
    vehicle = db.get(Vehicle, vehicle_id)
    if vehicle is None:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    if user.role != "admin" and vehicle.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not allowed to view this vehicle")
    rows = db.find(
        AIRecommendation,
        {"vehicle_id": vehicle_id},
        sort=[("created_at", -1)],
    )
    return [_to_out(db, row) for row in rows]


@router.get("/model-metrics", response_model=ModelMetricsOut)
def model_metrics(user: User = Depends(get_current_user)) -> ModelMetricsOut:
    _ = user
    return ModelMetricsOut(**metrics_payload(settings.ai_provider))
