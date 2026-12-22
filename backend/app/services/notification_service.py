"""Create persisted notifications and push live WebSocket events."""

from __future__ import annotations

from app.database import Store
from app.models import Booking, Notification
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


def notification_payload(note: Notification, extra: dict | None = None) -> dict:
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
        },
    }
    if extra:
        payload.update(extra)
    return payload


async def push_notification(note: Notification, extra: dict | None = None) -> None:
    await manager.send_to_user(note.user_id, notification_payload(note, extra))


STATUS_LABELS = {
    "booked": "Booked",
    "checked_in": "Checked in",
    "in_progress": "In progress",
    "quality_check": "Quality check",
    "ready": "Ready for pickup",
    "completed": "Completed",
    "cancelled": "Cancelled",
}


async def notify_booking_created(db: Store, booking: Booking) -> list[Notification]:
    confirmation = create_notification(
        db,
        user_id=booking.user_id,
        booking_id=booking.id,
        ntype="status_update",
        title="Booking confirmed",
        message=(
            f"Your service is booked for {booking.scheduled_date.isoformat()} "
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
    return [confirmation, reminder]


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
