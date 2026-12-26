"""Pydantic request and response schemas."""

from __future__ import annotations

import re
from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

from app.services.clock import today_colombo

MIN_VEHICLE_YEAR = 1980
PLATE_MAX_LENGTH = 12
_PROVINCES = "WP|CP|SP|NP|EP|NC|NW|SG|UP"
_PLATE = re.compile(rf"^((?:{_PROVINCES})?)([A-Z]{{2,3}}|\d{{2,3}})(\d{{4}})$")


def canonical_sri_lankan_plate(value: str) -> str | None:
    compact = re.sub(r"[\s-]", "", value.strip().upper())
    if not compact or len(compact) > PLATE_MAX_LENGTH:
        return None
    match = _PLATE.fullmatch(compact)
    if not match:
        return None
    province, series, number = match.groups()
    body = f"{series}-{number}"
    return f"{province} {body}" if province else body


class VehicleRules(BaseModel):
    @field_validator("year", check_fields=False)
    @classmethod
    def year_in_range(cls, value: int | None) -> int | None:
        if value is None:
            return None
        current = today_colombo().year
        if value < MIN_VEHICLE_YEAR or value > current:
            raise ValueError(f"Year must be between {MIN_VEHICLE_YEAR} and {current}")
        return value

    @field_validator("license_plate", check_fields=False)
    @classmethod
    def sri_lankan_plate(cls, value: str | None) -> str | None:
        if value is None:
            return None
        plate = canonical_sri_lankan_plate(value)
        if plate is None:
            raise ValueError("Enter a Sri Lankan license plate, such as WP CAB-1234 or 253-1234")
        return plate

    @field_validator("last_service_date", check_fields=False)
    @classmethod
    def service_date_not_future(cls, value: date | None) -> date | None:
        if value is not None and value > today_colombo():
            raise ValueError("Last service date cannot be in the future")
        return value

    @field_validator("last_service_mileage_km", check_fields=False)
    @classmethod
    def service_km_not_negative(cls, value: int | None) -> int | None:
        if value is not None and value < 0:
            raise ValueError("Last service km cannot be negative")
        return value

    @model_validator(mode="after")
    def service_km_within_current(self):
        last_km = getattr(self, "last_service_mileage_km", None)
        current_km = getattr(self, "current_mileage_km", None)
        if last_km is not None and current_km is not None and last_km > current_km:
            raise ValueError("Last service km cannot be greater than the current mileage")
        return self


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)
    phone: str

    @field_validator("phone")
    @classmethod
    def phone_must_be_ten_digits(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned.isascii() or not cleaned.isdigit() or len(cleaned) != 10:
            raise ValueError("Phone number must be exactly 10 digits")
        return cleaned


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserOut(ORMModel):
    id: int
    name: str
    email: EmailStr
    phone: str | None
    role: Literal["customer", "admin"]
    created_at: datetime


class VehicleCreate(VehicleRules):
    make: str = Field(min_length=1, max_length=80)
    model: str = Field(min_length=1, max_length=80)
    year: int
    license_plate: str = Field(min_length=2, max_length=PLATE_MAX_LENGTH)
    current_mileage_km: int = Field(ge=0)
    driving_habit: Literal["city", "highway", "mixed"] = "mixed"
    last_service_date: date | None = None
    last_service_mileage_km: int | None = None
    service_history_notes: str | None = None


class VehicleUpdate(VehicleRules):
    make: str | None = Field(default=None, min_length=1, max_length=80)
    model: str | None = Field(default=None, min_length=1, max_length=80)
    year: int | None = None
    license_plate: str | None = Field(default=None, min_length=2, max_length=PLATE_MAX_LENGTH)
    current_mileage_km: int | None = Field(default=None, ge=0)
    driving_habit: Literal["city", "highway", "mixed"] | None = None
    last_service_date: date | None = None
    last_service_mileage_km: int | None = None
    service_history_notes: str | None = None


class MileageUpdate(BaseModel):
    current_mileage_km: int = Field(ge=0)


class VehicleOut(ORMModel):
    id: int
    user_id: int
    make: str
    model: str
    year: int
    license_plate: str
    current_mileage_km: int
    driving_habit: str
    last_service_date: date | None
    last_service_mileage_km: int | None
    service_history_notes: str | None


class PackageOut(ORMModel):
    id: int
    name: str
    category: str
    description: str | None
    base_price: float
    duration_mins: int
    recommended_interval_km: int | None
    included_items: list[Any]


class CenterOut(ORMModel):
    id: int
    name: str
    address: str
    phone: str | None
    latitude: float
    longitude: float
    max_slots_per_hour: int
    rating: float


class NearbyCenterOut(CenterOut):
    distance_km: float
    available_slots_today: int


class SlotOut(BaseModel):
    time_slot: str
    remaining_capacity: int
    max_slots_per_hour: int
    available: bool


class BookingCreate(BaseModel):
    vehicle_id: int
    center_id: int
    package_id: int | None = None
    package_ids: list[int] = Field(default_factory=list)
    scheduled_date: date
    time_slot: str
    notes: str | None = None

    def selected_package_ids(self) -> list[int]:
        ids: list[int] = []
        for item in [*(self.package_ids or []), self.package_id]:
            if item is None:
                continue
            value = int(item)
            if value not in ids:
                ids.append(value)
        return ids


class BookingOut(ORMModel):
    id: int
    user_id: int
    vehicle_id: int
    center_id: int
    package_id: int
    package_ids: list[int] = []
    scheduled_date: date
    time_slot: str
    status: str
    total_price: float
    notes: str | None
    created_at: datetime
    vehicle: VehicleOut | None = None
    package: PackageOut | None = None
    packages: list[PackageOut] = []
    center: CenterOut | None = None
    customer_name: str | None = None
    customer_email: str | None = None
    license_plate: str | None = None


class StatusUpdate(BaseModel):
    status: Literal[
        "booked",
        "checked_in",
        "in_progress",
        "quality_check",
        "ready",
        "completed",
        "cancelled",
    ]


class RecommendationOut(ORMModel):
    id: int
    vehicle_id: int
    mileage_at_request: int
    predicted_urgency: str
    confidence_score: float
    recommended_package_ids: list[Any]
    predictive_alerts: list[Any]
    explanation_text: str
    engine_used: str
    created_at: datetime
    recommended_packages: list[PackageOut] = []
    feature_weights: dict[str, float] = {}
    service_categories: list[str] = []
    input_factors: dict[str, Any] = {}


class NotificationBookingDetails(BaseModel):
    customer: str
    vehicle: str
    plate: str
    service: str
    date: str
    time: str = ""


class NotificationOut(ORMModel):
    id: int
    user_id: int
    booking_id: int | None
    type: str
    title: str
    message: str
    is_read: bool
    created_at: datetime
    details: NotificationBookingDetails | None = None


class ModelMetricsOut(BaseModel):
    accuracy: float
    f1_score: float
    feature_importances: dict[str, float]
    category_accuracy: float | None = None
    model_type: str | None = None
    classes: list[str] = []
    ai_provider: str
    engine_available: bool = True


class AdminKpis(BaseModel):
    todays_bookings: int
    cars_in_bay: int
    ready_for_pickup: int
    ai_recommendations_generated: int


class CustomerDirectoryItem(BaseModel):
    id: int
    name: str
    email: EmailStr
    phone: str | None
    vehicles: list[VehicleOut]


TokenResponse.model_rebuild()
