"""Booking creation, listing, and hourly slot availability."""

from datetime import date
from threading import Lock

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.auth import get_current_user
from app.database import Store, get_db
from app.models import Booking, ServiceCenter, ServicePackage, User, Vehicle
from app.schemas import BookingCreate, BookingOut, SlotOut
from app.services.notification_service import notify_booking_created, push_notification
from app.services.slot_service import list_slots, normalize_slot, remaining_capacity

router = APIRouter(prefix="/api/bookings", tags=["bookings"])
_booking_lock = Lock()


def serialize_booking(booking: Booking) -> BookingOut:
    data = BookingOut.model_validate(booking)
    data.customer_name = booking.user.name if booking.user else None
    data.customer_email = booking.user.email if booking.user else None
    data.license_plate = booking.vehicle.license_plate if booking.vehicle else None
    return data


def attach_booking(db: Store, booking: Booking) -> Booking:
    booking.user = db.get(User, booking.user_id)
    booking.vehicle = db.get(Vehicle, booking.vehicle_id)
    booking.package = db.get(ServicePackage, booking.package_id)
    booking.center = db.get(ServiceCenter, booking.center_id)
    return booking


def load_booking(db: Store, booking_id: int) -> Booking | None:
    booking = db.get(Booking, booking_id)
    if booking is None:
        return None
    return attach_booking(db, booking)


@router.get("/available-slots", response_model=list[SlotOut])
def available_slots(
    center_id: int = Query(...),
    date_value: date = Query(..., alias="date"),
    db: Store = Depends(get_db),
) -> list[dict]:
    center = db.get(ServiceCenter, center_id)
    if center is None:
        raise HTTPException(status_code=404, detail="Service center not found")
    return list_slots(db, center, date_value)


@router.get("", response_model=list[BookingOut])
def list_bookings(
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> list[BookingOut]:
    query = {} if user.role == "admin" else {"user_id": user.id}
    bookings = db.find(Booking, query, sort=[("scheduled_date", -1), ("time_slot", -1)])
    return [serialize_booking(attach_booking(db, item)) for item in bookings]


@router.post("", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
async def create_booking(
    payload: BookingCreate,
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> BookingOut:
    try:
        time_slot = normalize_slot(payload.time_slot)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    vehicle = db.get(Vehicle, payload.vehicle_id)
    if vehicle is None or (user.role != "admin" and vehicle.user_id != user.id):
        raise HTTPException(status_code=404, detail="Vehicle not found")
    center = db.get(ServiceCenter, payload.center_id)
    package = db.get(ServicePackage, payload.package_id)
    if center is None:
        raise HTTPException(status_code=404, detail="Service center not found")
    if package is None:
        raise HTTPException(status_code=404, detail="Service package not found")
    if payload.scheduled_date < date.today():
        raise HTTPException(status_code=400, detail="Cannot book a past date")

    with _booking_lock:
        remaining = remaining_capacity(db, center, payload.scheduled_date, time_slot)
        if remaining <= 0:
            raise HTTPException(status_code=409, detail="Selected time slot is fully booked")

        booking = Booking(
            user_id=vehicle.user_id,
            vehicle_id=vehicle.id,
            center_id=center.id,
            package_id=package.id,
            scheduled_date=payload.scheduled_date,
            time_slot=time_slot,
            status="booked",
            total_price=package.base_price,
            notes=payload.notes,
        )
        db.insert(booking)
        notes = await notify_booking_created(db, booking)

    for note in notes:
        await push_notification(note, extra={"event": "booking_created", "booking_id": booking.id})

    loaded = load_booking(db, booking.id)
    assert loaded is not None
    return serialize_booking(loaded)


@router.get("/{booking_id}", response_model=BookingOut)
def get_booking(
    booking_id: int,
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> BookingOut:
    booking = load_booking(db, booking_id)
    if booking is None:
        raise HTTPException(status_code=404, detail="Booking not found")
    if user.role != "admin" and booking.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not allowed to view this booking")
    return serialize_booking(booking)
