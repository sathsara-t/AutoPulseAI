"""Create persisted notifications and push live WebSocket events."""

from __future__ import annotations

from app.database import Store
from app.models import Booking, Notification, ServiceCenter, ServicePackage, User, Vehicle
from app.websocket import manager


def create_notification(
    db: Store,
    *,
    user_id: int,
    booking_id: int | None,
    ntype: str,
    title: str,
    message: str,
) -> Notification:
    note = Notification(
        user_id=user_id,
        booking_id=booking_id,
        type=ntype,
        title=title,
        message=message,
        is_read=False,
    )
    db.insert(note)
    return note


def booking_notification_details(db: Store, booking_id: int | None) -> dict | None:
    if not booking_id:
        return None
    booking = db.get(Booking, booking_id)
    if booking is None:
        return None
    customer = db.get(User, booking.user_id)
    vehicle = db.get(Vehicle, booking.vehicle_id)
    vehicle_name = f"{vehicle.make} {vehicle.model}".strip() if vehicle else ""
    return {
        "customer": customer.name if customer else "Unknown customer",
        "vehicle": vehicle_name or "Unknown vehicle",
        "plate": vehicle.license_plate if vehicle else "Unknown plate",
        "service": _booking_service_names(db, booking),
        "date": booking.scheduled_date.isoformat() if booking.scheduled_date else "",
        "time": booking.time_slot or "",
    }


def serialize_notification(db: Store, note: Notification, *, include_details: bool = False) -> dict:
    payload = {
        "id": note.id,
        "user_id": note.user_id,
        "booking_id": note.booking_id,
        "type": note.type,
        "title": note.title,
        "message": note.message,
        "is_read": note.is_read,
        "created_at": note.created_at.isoformat() if note.created_at else None,
        "details": booking_notification_details(db, note.booking_id) if include_details else None,
    }
    return payload


def notification_payload(note: Notification, extra: dict | None = None, details: dict | None = None) -> dict:
    payload = {
        "event": "notification",
        "notification": {
            "id": note.id,
            "user_id": note.user_id,
            "booking_id": note.booking_id,
            "type": note.type,
            "title": note.title,
            "message": note.message,
            "is_read": note.is_read,
            "created_at": note.created_at.isoformat() if note.created_at else None,
            "details": details,
        },
    }
    if extra:
        payload.update(extra)
    return payload


async def push_notification(note: Notification, extra: dict | None = None, details: dict | None = None) -> None:
    await manager.send_to_user(note.user_id, notification_payload(note, extra, details))


STATUS_LABELS = {
    "booked": "Booked",
    "checked_in": "Checked in",
    "in_progress": "In progress",
    "quality_check": "Quality check",
    "ready": "Ready for pickup",
    "completed": "Completed",
    "cancelled": "Cancelled",
}


def _booking_service_names(db: Store, booking: Booking) -> str:
    names = []
    for package_id in booking.selected_package_ids():
        package = db.get(ServicePackage, package_id)
        if package:
            names.append(package.name)
    return ", ".join(names) if names else "service"


async def notify_booking_created(db: Store, booking: Booking) -> list[Notification]:
    services = _booking_service_names(db, booking)
    confirmation = create_notification(
        db,
        user_id=booking.user_id,
        booking_id=booking.id,
        ntype="status_update",
        title="Booking confirmed",
        message=(
            f"Your {services} booking is confirmed for {booking.scheduled_date.isoformat()} "
            f"at {booking.time_slot}."
        ),
    )
    reminder = create_notification(
        db,
        user_id=booking.user_id,
        booking_id=booking.id,
        ntype="reminder",
        title="Upcoming service reminder",
        message=(
            f"Reminder: arrive a few minutes early for your {booking.time_slot} appointment "
            f"on {booking.scheduled_date.isoformat()}."
        ),
    )
    notes = [confirmation, reminder]

    customer = db.get(User, booking.user_id)
    vehicle = db.get(Vehicle, booking.vehicle_id)
    center = db.get(ServiceCenter, booking.center_id)
    customer_name = customer.name if customer else "A customer"
    plate = vehicle.license_plate if vehicle else "a vehicle"
    center_name = center.name if center else "a service center"
    for admin in db.find(User, {"role": "admin"}):
        notes.append(
            create_notification(
                db,
                user_id=admin.id,
                booking_id=booking.id,
                ntype="status_update",
                title="New booking received",
                message=(
                    f"{customer_name} booked {services} for {plate} at {center_name} "
                    f"on {booking.scheduled_date.isoformat()} at {booking.time_slot}."
                ),
            )
        )
    return notes


async def notify_booking_updated(db: Store, booking: Booking) -> list[Notification]:
    services = _booking_service_names(db, booking)
    when = f"{booking.scheduled_date.isoformat()} at {booking.time_slot}"
    note = create_notification(
        db,
        user_id=booking.user_id,
        booking_id=booking.id,
        ntype="status_update",
        title="Booking updated",
        message=f"Your {services} booking was updated for {when}.",
    )
    notes = [note]
    customer = db.get(User, booking.user_id)
    vehicle = db.get(Vehicle, booking.vehicle_id)
    customer_name = customer.name if customer else "A customer"
    plate = vehicle.license_plate if vehicle else "a vehicle"
    for admin in db.find(User, {"role": "admin"}):
        notes.append(
            create_notification(
                db,
                user_id=admin.id,
                booking_id=booking.id,
                ntype="status_update",
                title="Booking updated",
                message=f"{customer_name} updated the {services} booking for {plate} to {when}.",
            )
        )
    return notes


async def notify_booking_deleted(db: Store, booking: Booking) -> list[Notification]:
    services = _booking_service_names(db, booking)
    when = f"{booking.scheduled_date.isoformat()} at {booking.time_slot}"
    note = create_notification(
        db,
        user_id=booking.user_id,
        booking_id=booking.id,
        ntype="status_update",
        title="Booking deleted",
        message=f"Your {services} booking for {when} was deleted.",
    )
    notes = [note]
    customer = db.get(User, booking.user_id)
    vehicle = db.get(Vehicle, booking.vehicle_id)
    customer_name = customer.name if customer else "A customer"
    plate = vehicle.license_plate if vehicle else "a vehicle"
    for admin in db.find(User, {"role": "admin"}):
        notes.append(
            create_notification(
                db,
                user_id=admin.id,
                booking_id=booking.id,
                ntype="status_update",
                title="Booking deleted",
                message=f"{customer_name} deleted the {services} booking for {plate} on {when}.",
            )
        )
    return notes


async def notify_status_change(db: Store, booking: Booking) -> Notification:
    label = STATUS_LABELS.get(booking.status, booking.status)
    note = create_notification(
        db,
        user_id=booking.user_id,
        booking_id=booking.id,
        ntype="status_update",
        title=f"Service status: {label}",
        message=f"Booking #{booking.id} is now {label.lower()}.",
    )
    await push_notification(
        note,
        extra={
            "event": "status_update",
            "booking_id": booking.id,
            "status": booking.status,
        },
    )
    return note
