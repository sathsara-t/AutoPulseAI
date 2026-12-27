"""Booking creation, listing, and hourly slot availability."""

from threading import Lock

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.auth import get_current_user, get_user_from_token, oauth2_scheme_optional
from app.database import DuplicateKeyError, Store, get_db
from app.models import Booking, ServiceCenter, ServicePackage, User, Vehicle
from app.schemas import BookingCreate, BookingOut, PackageOut, SlotOut
from app.services.clock import today_colombo
from app.services.notification_service import (
    booking_notification_details,
    notify_booking_created,
    notify_booking_deleted,
    notify_booking_updated,
    push_notification,
)
from app.services.slot_service import (
    has_duplicate_booking,
    list_slots,
    normalize_slot,
    remaining_capacity,
    slot_is_in_future,
)

router = APIRouter(prefix="/api/bookings", tags=["bookings"])
_booking_lock = Lock()


def serialize_booking(booking: Booking) -> BookingOut:
    data = BookingOut.model_validate(booking)
    data.customer_name = booking.user.name if booking.user else None
    data.customer_email = booking.user.email if booking.user else None
    data.license_plate = booking.vehicle.license_plate if booking.vehicle else None
    packages = [item for item in (booking.packages or []) if item is not None]
    if not packages and booking.package is not None:
        packages = [booking.package]
    data.packages = [PackageOut.model_validate(item) for item in packages]
    data.package_ids = [item.id for item in packages if item.id is not None]
    data.package = data.packages[0] if data.packages else None
    if data.package_ids:
        data.package_id = data.package_ids[0]
    return data


def attach_booking(db: Store, booking: Booking) -> Booking:
    booking.user = db.get(User, booking.user_id)
    booking.vehicle = db.get(Vehicle, booking.vehicle_id)
    booking.center = db.get(ServiceCenter, booking.center_id)
    package_ids = booking.selected_package_ids()
    booking.package_ids = package_ids
    booking.packages = [pkg for pkg in (db.get(ServicePackage, package_id) for package_id in package_ids) if pkg]
    booking.package = booking.packages[0] if booking.packages else db.get(ServicePackage, booking.package_id)
    if booking.package and booking.package.id and booking.package.id not in booking.package_ids:
        booking.package_ids = [booking.package.id, *booking.package_ids]
        booking.packages = [booking.package, *booking.packages]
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
    exclude_booking_id: int | None = Query(default=None),
    token: str | None = Depends(oauth2_scheme_optional),
    db: Store = Depends(get_db),
) -> list[dict]:
    center = db.get(ServiceCenter, center_id)
    if center is None:
        raise HTTPException(status_code=404, detail="Service center not found")
    if exclude_booking_id is not None:
        if not token:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sign in to edit a booking")
        user = get_user_from_token(token, db)
        existing = db.get(Booking, exclude_booking_id)
        if existing is None or (user.role != "admin" and existing.user_id != user.id):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not allowed to edit this booking")
    return list_slots(db, center, date_value, exclude_booking_id=exclude_booking_id)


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

    package_ids = payload.selected_package_ids()
    if not package_ids:
        raise HTTPException(status_code=400, detail="Select at least one service")

    vehicle = db.get(Vehicle, payload.vehicle_id)
    if vehicle is None or (user.role != "admin" and vehicle.user_id != user.id):
        raise HTTPException(status_code=404, detail="Vehicle not found")
    center = db.get(ServiceCenter, payload.center_id)
    packages = [db.get(ServicePackage, package_id) for package_id in package_ids]
    if center is None:
        raise HTTPException(status_code=404, detail="Service center not found")
    if any(package is None for package in packages):
        raise HTTPException(status_code=404, detail="Service package not found")
    if payload.scheduled_date < today_colombo():
        raise HTTPException(status_code=400, detail="Cannot book a past date")
    if not slot_is_in_future(payload.scheduled_date, time_slot):
        raise HTTPException(status_code=400, detail="Choose a time slot after the current time")

    selected = [package for package in packages if package is not None]
    total_price = float(sum(package.base_price for package in selected))

    with _booking_lock:
        if has_duplicate_booking(db, vehicle.id, center.id, payload.scheduled_date, time_slot):
            raise HTTPException(
                status_code=409,
                detail="This vehicle already has a booking at this service center for the selected date and time slot.",
            )

        remaining = remaining_capacity(db, center, payload.scheduled_date, time_slot)
        if remaining <= 0:
            raise HTTPException(
                status_code=409,
                detail="Selected time slot is fully booked. Please choose another time slot.",
            )

        booking = Booking(
            user_id=vehicle.user_id,
            vehicle_id=vehicle.id,
            center_id=center.id,
            package_id=selected[0].id or 0,
            package_ids=[package.id for package in selected if package.id is not None],
            scheduled_date=payload.scheduled_date,
            time_slot=time_slot,
            status="booked",
            total_price=total_price,
            notes=payload.notes,
        )
        try:
            db.insert(booking)
        except DuplicateKeyError as exc:
            raise HTTPException(
                status_code=409,
                detail="This vehicle already has a booking at this service center for the selected date and time slot.",
            ) from exc

    notes = await notify_booking_created(db, booking)

    for note in notes:
        recipient = db.get(User, note.user_id)
        details = booking_notification_details(db, note.booking_id) if recipient and recipient.role == "admin" else None
        await push_notification(
            note,
            extra={"event": "booking_created", "booking_id": booking.id},
            details=details,
        )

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


def _editable_booking(booking: Booking | None, user: User) -> Booking:
    if booking is None:
        raise HTTPException(status_code=404, detail="Booking not found")
    if user.role != "admin" and booking.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not allowed to change this booking")
    if booking.status != "booked":
        raise HTTPException(status_code=409, detail="Only bookings that have not started can be changed")
    return booking


def _selection_for_save(
    payload: BookingCreate,
    user: User,
    db: Store,
    *,
    owner_id: int,
) -> tuple[str, Vehicle, ServiceCenter, list[ServicePackage], float]:
    try:
        time_slot = normalize_slot(payload.time_slot)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    package_ids = payload.selected_package_ids()
    if not package_ids:
        raise HTTPException(status_code=400, detail="Select at least one service")

    vehicle = db.get(Vehicle, payload.vehicle_id)
    if vehicle is None or vehicle.user_id != owner_id or (user.role != "admin" and vehicle.user_id != user.id):
        raise HTTPException(status_code=404, detail="Vehicle not found")
    center = db.get(ServiceCenter, payload.center_id)
    packages = [db.get(ServicePackage, package_id) for package_id in package_ids]
    if center is None:
        raise HTTPException(status_code=404, detail="Service center not found")
    if any(package is None for package in packages):
        raise HTTPException(status_code=404, detail="Service package not found")
    if payload.scheduled_date < today_colombo():
        raise HTTPException(status_code=400, detail="Cannot book a past date")
    if not slot_is_in_future(payload.scheduled_date, time_slot):
        raise HTTPException(status_code=400, detail="Choose a time slot after the current time")

    selected = [package for package in packages if package is not None]
    total_price = float(sum(package.base_price for package in selected))
    return time_slot, vehicle, center, selected, total_price


async def _push_booking_notes(db: Store, notes, booking_id: int, event: str) -> None:
    for note in notes:
        recipient = db.get(User, note.user_id)
        details = booking_notification_details(db, note.booking_id) if recipient and recipient.role == "admin" else None
        await push_notification(
            note,
            extra={"event": event, "booking_id": booking_id},
            details=details,
        )


@router.put("/{booking_id}", response_model=BookingOut)
async def update_booking(
    booking_id: int,
    payload: BookingCreate,
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> BookingOut:
    booking = _editable_booking(load_booking(db, booking_id), user)
    time_slot, vehicle, center, selected, total_price = _selection_for_save(
        payload,
        user,
        db,
        owner_id=booking.user_id,
    )

    with _booking_lock:
        remaining = remaining_capacity(db, center, payload.scheduled_date, time_slot, exclude_booking_id=booking.id)
        if remaining <= 0:
            raise HTTPException(status_code=409, detail="Selected time slot is fully booked")

        booking.vehicle_id = vehicle.id
        booking.center_id = center.id
        booking.package_id = selected[0].id or 0
        booking.package_ids = [package.id for package in selected if package.id is not None]
        booking.scheduled_date = payload.scheduled_date
        booking.time_slot = time_slot
        booking.total_price = total_price
        booking.notes = payload.notes
        db.save(booking)

    notes = await notify_booking_updated(db, booking)
    await _push_booking_notes(db, notes, booking.id, "booking_updated")
    loaded = load_booking(db, booking.id)
    assert loaded is not None
    return serialize_booking(loaded)


@router.delete("/{booking_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_booking(
    booking_id: int,
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> None:
    booking = _editable_booking(load_booking(db, booking_id), user)
    notes = await notify_booking_deleted(db, booking)
    await _push_booking_notes(db, notes, booking.id, "booking_deleted")
    db.delete(booking)
