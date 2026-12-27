"""Hourly slot capacity checks for service-center bookings."""

from __future__ import annotations

from datetime import date, datetime

from app.database import Store
from app.models import Booking, ServiceCenter
from app.services.clock import now_colombo, today_colombo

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


def active_booking_count(
    db: Store,
    center_id: int,
    scheduled_date: date,
    time_slot: str,
    exclude_booking_id: int | None = None,
) -> int:
    query: dict = {
        "center_id": center_id,
        "scheduled_date": scheduled_date.isoformat(),
        "time_slot": time_slot,
        "status": {"$in": list(ACTIVE_STATUSES)},
    }
    if exclude_booking_id is not None:
        query["id"] = {"$ne": int(exclude_booking_id)}
    return db.count(Booking, query)


def has_duplicate_booking(
    db: Store,
    vehicle_id: int,
    center_id: int,
    scheduled_date: date,
    time_slot: str,
) -> bool:
    return (
        db.count(
            Booking,
            {
                "vehicle_id": vehicle_id,
                "center_id": center_id,
                "scheduled_date": scheduled_date.isoformat(),
                "time_slot": time_slot,
                "status": {"$in": list(ACTIVE_STATUSES)},
            },
        )
        > 0
    )


def remaining_capacity(
    db: Store,
    center: ServiceCenter,
    scheduled_date: date,
    time_slot: str,
    exclude_booking_id: int | None = None,
) -> int:
    used = active_booking_count(db, center.id, scheduled_date, time_slot, exclude_booking_id)
    return max(0, center.max_slots_per_hour - used)


def slot_datetime(scheduled_date: date, time_slot: str) -> datetime:
    hour = int(time_slot.split(":")[0])
    return datetime(
        scheduled_date.year,
        scheduled_date.month,
        scheduled_date.day,
        hour,
        0,
        tzinfo=now_colombo().tzinfo,
    )


def slot_is_in_future(scheduled_date: date, time_slot: str, now: datetime | None = None) -> bool:
    current = now or now_colombo()
    if scheduled_date > current.date():
        return True
    if scheduled_date < current.date():
        return False
    return slot_datetime(scheduled_date, time_slot) > current


def list_slots(
    db: Store,
    center: ServiceCenter,
    scheduled_date: date,
    exclude_booking_id: int | None = None,
) -> list[dict]:
    slots = []
    current = now_colombo()
    for time_slot in hourly_slots():
        if not slot_is_in_future(scheduled_date, time_slot, current):
            continue
        remaining = remaining_capacity(db, center, scheduled_date, time_slot, exclude_booking_id)
        slots.append(
            {
                "time_slot": time_slot,
                "remaining_capacity": remaining,
                "max_slots_per_hour": center.max_slots_per_hour,
                "available": remaining > 0,
            }
        )
    return slots


def available_slots_today(db: Store, center: ServiceCenter, day: date | None = None) -> int:
    target = day or today_colombo()
    return sum(slot["remaining_capacity"] for slot in list_slots(db, center, target) if slot["available"])
