"""Admin dashboard APIs: KPIs, appointments, directory, model health."""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query

from app.services.clock import today_colombo

from app.auth import require_admin
from app.config import get_settings
from app.database import Store, get_db
from app.models import AIRecommendation, Booking, User, Vehicle
from app.routers.bookings import attach_booking, load_booking, serialize_booking
from app.schemas import AdminKpis, BookingOut, CustomerDirectoryItem, ModelMetricsOut, StatusUpdate, VehicleOut
from app.services.ai_service import metrics_payload
from app.services.notification_service import notify_status_change

router = APIRouter(prefix="/api/admin", tags=["admin"])
settings = get_settings()

IN_BAY = ("checked_in", "in_progress", "quality_check")


@router.get("/kpis", response_model=AdminKpis)
def kpis(_: User = Depends(require_admin), db: Store = Depends(get_db)) -> AdminKpis:
    today = today_colombo().isoformat()
    return AdminKpis(
        todays_bookings=db.count(Booking, {"scheduled_date": today}),
        cars_in_bay=db.count(Booking, {"status": {"$in": list(IN_BAY)}}),
        ready_for_pickup=db.count(Booking, {"status": "ready"}),
        ai_recommendations_generated=db.count(AIRecommendation),
    )


@router.get("/bookings", response_model=list[BookingOut])
def admin_bookings(
    status: str | None = Query(default=None),
    date_value: date | None = Query(default=None, alias="date"),
    q: str | None = Query(default=None),
    _: User = Depends(require_admin),
    db: Store = Depends(get_db),
) -> list[BookingOut]:
    query: dict = {}
    if status:
        query["status"] = status
    if date_value:
        query["scheduled_date"] = date_value.isoformat()
    rows = db.find(Booking, query, sort=[("scheduled_date", -1), ("time_slot", -1)])
    attached = [attach_booking(db, item) for item in rows]
    if q:
        needle = q.strip().lower()
        attached = [
            item
            for item in attached
            if needle in (item.vehicle.license_plate if item.vehicle else "").lower()
            or needle in (item.user.name if item.user else "").lower()
            or needle in (item.user.email if item.user else "").lower()
        ]
    return [serialize_booking(item) for item in attached]


@router.patch("/bookings/{booking_id}/status", response_model=BookingOut)
async def update_status(
    booking_id: int,
    payload: StatusUpdate,
    _: User = Depends(require_admin),
    db: Store = Depends(get_db),
) -> BookingOut:
    booking = load_booking(db, booking_id)
    if booking is None:
        raise HTTPException(status_code=404, detail="Booking not found")
    booking.status = payload.status
    if payload.status == "completed" and booking.vehicle:
        booking.vehicle.last_service_date = booking.scheduled_date
        booking.vehicle.last_service_mileage_km = booking.vehicle.current_mileage_km
        db.save(booking.vehicle)
    db.save(booking)
    await notify_status_change(db, booking)
    loaded = load_booking(db, booking_id)
    assert loaded is not None
    return serialize_booking(loaded)


@router.get("/customers", response_model=list[CustomerDirectoryItem])
def customers(_: User = Depends(require_admin), db: Store = Depends(get_db)) -> list[CustomerDirectoryItem]:
    users = db.find(User, {"role": "customer"}, sort=[("name", 1)])
    return [
        CustomerDirectoryItem(
            id=user.id,
            name=user.name,
            email=user.email,
            phone=user.phone,
            vehicles=[
                VehicleOut.model_validate(vehicle)
                for vehicle in db.find(Vehicle, {"user_id": user.id}, sort=[("id", 1)])
            ],
        )
        for user in users
    ]


@router.get("/model-health", response_model=ModelMetricsOut)
def model_health(_: User = Depends(require_admin)) -> ModelMetricsOut:
    return ModelMetricsOut(**metrics_payload(settings.ai_provider))
