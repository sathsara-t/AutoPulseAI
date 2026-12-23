"""Service center listing and nearby search."""

from fastapi import APIRouter, Depends, Query

from app.database import Store, get_db
from app.models import ServiceCenter
from app.schemas import CenterOut, NearbyCenterOut
from app.services.clock import today_colombo
from app.services.geo_service import haversine_km
from app.services.slot_service import available_slots_today

router = APIRouter(prefix="/api/centers", tags=["centers"])


@router.get("", response_model=list[CenterOut])
def list_centers(db: Store = Depends(get_db)) -> list[ServiceCenter]:
    return db.find(ServiceCenter, sort=[("name", 1)])


@router.get("/nearby", response_model=list[NearbyCenterOut])
def nearby_centers(
    lat: float = Query(..., ge=-90, le=90),
    lng: float = Query(..., ge=-180, le=180),
    db: Store = Depends(get_db),
) -> list[NearbyCenterOut]:
    today = today_colombo()
    results: list[NearbyCenterOut] = []
    for center in db.find(ServiceCenter):
        distance = haversine_km(lat, lng, center.latitude, center.longitude)
        results.append(
            NearbyCenterOut(
                id=center.id,
                name=center.name,
                address=center.address,
                phone=center.phone,
                latitude=center.latitude,
                longitude=center.longitude,
                max_slots_per_hour=center.max_slots_per_hour,
                rating=center.rating,
                distance_km=round(distance, 2),
                available_slots_today=available_slots_today(db, center, today),
            )
        )
    results.sort(key=lambda item: item.distance_km)
    return results
