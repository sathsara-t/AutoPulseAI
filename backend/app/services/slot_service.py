"""Hourly slot capacity checks for service-center bookings."""

from __future__ import annotations

from datetime import date

from app.database import Store
from app.models import Booking, ServiceCenter

OPEN_HOUR = 8
CLOSE_HOUR = 17
ACTIVE_STATUSES = (
    "booked",
    "checked_in",
    "in_progress",
    "quality_check",
    "ready",
    "completed",
)


def hourly_slots() -> list[str]:
    return [f"{hour:02d}:00" for hour in range(OPEN_HOUR, CLOSE_HOUR + 1)]


def normalize_slot(time_slot: str) -> str:
    value = time_slot.strip()
    if len(value) == 4:
        value = f"0{value}"
    if value not in hourly_slots():
        raise ValueError("time_slot must be an hourly value between 08:00 and 17:00")
    return value


def active_booking_count(db: Store, center_id: int, scheduled_date: date, time_slot: str) -> int:
    return db.count(
        Booking,
        {
            "center_id": center_id,
            "scheduled_date": scheduled_date.isoformat(),
            "time_slot": time_slot,
            "status": {"$in": list(ACTIVE_STATUSES)},
        },
    )


def remaining_capacity(db: Store, center: ServiceCenter, scheduled_date: date, time_slot: str) -> int:
    used = active_booking_count(db, center.id, scheduled_date, time_slot)
    return max(0, center.max_slots_per_hour - used)


def list_slots(db: Store, center: ServiceCenter, scheduled_date: date) -> list[dict]:
    slots = []
    for time_slot in hourly_slots():
        remaining = remaining_capacity(db, center, scheduled_date, time_slot)
        slots.append(
            {
                "time_slot": time_slot,
                "remaining_capacity": remaining,
                "max_slots_per_hour": center.max_slots_per_hour,
                "available": remaining > 0,
            }
        )
    return slots


def available_slots_today(db: Store, center: ServiceCenter, day: date) -> int:
    return sum(slot["remaining_capacity"] for slot in list_slots(db, center, day))
