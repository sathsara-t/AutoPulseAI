"""MongoDB document models for the seven AutoPulse AI collections."""

from __future__ import annotations

from dataclasses import dataclass, field, fields
from datetime import date, datetime, timezone
from typing import Any, ClassVar


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def as_date(value: Any) -> date | None:
    if value is None or value == "":
        return None
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    return date.fromisoformat(str(value)[:10])


def as_datetime(value: Any) -> datetime | None:
    if value is None or value == "":
        return None
    if isinstance(value, datetime):
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value
    parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed


class Document:
    """Attribute-style Mongo document that Pydantic can read with from_attributes."""

    collection: ClassVar[str]
    date_fields: ClassVar[tuple[str, ...]] = ()
    datetime_fields: ClassVar[tuple[str, ...]] = ()
    float_fields: ClassVar[tuple[str, ...]] = ()

    def to_mongo(self) -> dict[str, Any]:
        data: dict[str, Any] = {}
        for item in fields(self):
            value = getattr(self, item.name)
            if item.name in self.date_fields and isinstance(value, date):
                value = value.isoformat()
            data[item.name] = value
        if self.id is not None:  # type: ignore[attr-defined]
            data["_id"] = self.id  # type: ignore[attr-defined]
        return data

    @classmethod
    def from_mongo(cls, doc: dict[str, Any]):
        payload: dict[str, Any] = {}
        names = {item.name for item in fields(cls)}
        for name in names:
            if name == "id":
                payload["id"] = int(doc.get("id", doc.get("_id")))
            elif name in doc:
                payload[name] = doc[name]
        for name in cls.date_fields:
            if name in payload:
                payload[name] = as_date(payload[name])
        for name in cls.datetime_fields:
            if name in payload:
                payload[name] = as_datetime(payload[name])
        for name in cls.float_fields:
            if name in payload and payload[name] is not None:
                payload[name] = float(payload[name])
        return cls(**payload)


@dataclass
class User(Document):
    collection: ClassVar[str] = "users"
    datetime_fields: ClassVar[tuple[str, ...]] = ("created_at",)

    id: int | None = None
    name: str = ""
    email: str = ""
    password_hash: str = ""
    phone: str | None = None
    role: str = "customer"
    created_at: datetime | None = None


@dataclass
class Vehicle(Document):
    collection: ClassVar[str] = "vehicles"
    date_fields: ClassVar[tuple[str, ...]] = ("last_service_date",)

    id: int | None = None
    user_id: int = 0
    make: str = ""
    model: str = ""
    year: int = 0
    license_plate: str = ""
    current_mileage_km: int = 0
    driving_habit: str = "mixed"
    last_service_date: date | None = None
    last_service_mileage_km: int | None = None
    service_history_notes: str | None = None


@dataclass
class ServicePackage(Document):
    collection: ClassVar[str] = "service_packages"
    float_fields: ClassVar[tuple[str, ...]] = ("base_price",)

    id: int | None = None
    name: str = ""
    category: str = ""
    description: str | None = None
    base_price: float = 0.0
    duration_mins: int = 0
    recommended_interval_km: int | None = None
    included_items: list[Any] = field(default_factory=list)


@dataclass
class ServiceCenter(Document):
    collection: ClassVar[str] = "service_centers"
    float_fields: ClassVar[tuple[str, ...]] = ("latitude", "longitude", "rating")

    id: int | None = None
    name: str = ""
    address: str = ""
    phone: str | None = None
    latitude: float = 0.0
    longitude: float = 0.0
    max_slots_per_hour: int = 3
    rating: float = 0.0


@dataclass
class Booking(Document):
    collection: ClassVar[str] = "bookings"
    date_fields: ClassVar[tuple[str, ...]] = ("scheduled_date",)
    datetime_fields: ClassVar[tuple[str, ...]] = ("created_at",)
    float_fields: ClassVar[tuple[str, ...]] = ("total_price",)

    id: int | None = None
    user_id: int = 0
    vehicle_id: int = 0
    center_id: int = 0
    package_id: int = 0
    package_ids: list[Any] = field(default_factory=list)
    scheduled_date: date | None = None
    time_slot: str = ""
    status: str = "booked"
    total_price: float = 0.0
    notes: str | None = None
    created_at: datetime | None = None
    user: User | None = None
    vehicle: Vehicle | None = None
    center: ServiceCenter | None = None
    package: ServicePackage | None = None
    packages: list[ServicePackage] = field(default_factory=list)

    def selected_package_ids(self) -> list[int]:
        ids = [int(item) for item in (self.package_ids or []) if item is not None]
        if not ids and self.package_id:
            ids = [int(self.package_id)]
        return ids

    def to_mongo(self) -> dict[str, Any]:
        data = super().to_mongo()
        data.pop("user", None)
        data.pop("vehicle", None)
        data.pop("center", None)
        data.pop("package", None)
        data.pop("packages", None)
        data["package_ids"] = self.selected_package_ids()
        if data["package_ids"] and not data.get("package_id"):
            data["package_id"] = data["package_ids"][0]
        return data


@dataclass
class AIRecommendation(Document):
    collection: ClassVar[str] = "ai_recommendations"
    datetime_fields: ClassVar[tuple[str, ...]] = ("created_at",)
    float_fields: ClassVar[tuple[str, ...]] = ("confidence_score",)

    id: int | None = None
    vehicle_id: int = 0
    mileage_at_request: int = 0
    predicted_urgency: str = "low"
    confidence_score: float = 0.0
    recommended_package_ids: list[Any] = field(default_factory=list)
    predictive_alerts: list[Any] = field(default_factory=list)
    explanation_text: str = ""
    engine_used: str = "ml_rule_fallback"
    created_at: datetime | None = None


@dataclass
class Notification(Document):
    collection: ClassVar[str] = "notifications"
    datetime_fields: ClassVar[tuple[str, ...]] = ("created_at",)

    id: int | None = None
    user_id: int = 0
    booking_id: int | None = None
    type: str = "status_update"
    title: str = ""
    message: str = ""
    is_read: bool = False
    created_at: datetime | None = None
