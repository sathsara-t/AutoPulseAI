"""MongoDB client, document store, indexes, and optional SQLite import."""

from __future__ import annotations

import json
import os
import sqlite3
from collections.abc import Generator
from pathlib import Path
from typing import Any, TypeVar

from dotenv import load_dotenv
from pymongo import ASCENDING, DESCENDING, MongoClient, ReturnDocument
from pymongo.collection import Collection
from pymongo.database import Database
from pymongo.errors import DuplicateKeyError, ServerSelectionTimeoutError

from app.models import (
    AIRecommendation,
    Booking,
    Document,
    Notification,
    ServiceCenter,
    ServicePackage,
    User,
    Vehicle,
    as_date,
    as_datetime,
    utcnow,
)

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

MONGO_URL = os.getenv("MONGO_URL", "mongodb://127.0.0.1:27017")
MONGO_DB = os.getenv("MONGO_DB", "autopulse")
SQLITE_PATH = BACKEND_DIR / "autocare.db"

T = TypeVar("T", bound=Document)

MODEL_BY_COLLECTION = {
    User.collection: User,
    Vehicle.collection: Vehicle,
    ServicePackage.collection: ServicePackage,
    ServiceCenter.collection: ServiceCenter,
    Booking.collection: Booking,
    AIRecommendation.collection: AIRecommendation,
    Notification.collection: Notification,
}

client = MongoClient(MONGO_URL, serverSelectionTimeoutMS=5000, tz_aware=True)
mongo_db: Database = client[MONGO_DB]


class Store:
    """Small persistence helper used by FastAPI routes and services."""

    def __init__(self, database: Database) -> None:
        self.database = database

    def collection(self, model: type[Document]) -> Collection:
        return self.database[model.collection]

    def get(self, model: type[T], item_id: int) -> T | None:
        doc = self.collection(model).find_one({"_id": int(item_id)})
        return model.from_mongo(doc) if doc else None

    def find_one(self, model: type[T], query: dict[str, Any] | None = None) -> T | None:
        doc = self.collection(model).find_one(query or {})
        return model.from_mongo(doc) if doc else None

    def find(
        self,
        model: type[T],
        query: dict[str, Any] | None = None,
        *,
        sort: list[tuple[str, int]] | None = None,
    ) -> list[T]:
        cursor = self.collection(model).find(query or {})
        if sort:
            cursor = cursor.sort(sort)
        return [model.from_mongo(doc) for doc in cursor]

    def count(self, model: type[Document], query: dict[str, Any] | None = None) -> int:
        return int(self.collection(model).count_documents(query or {}))

    def _normalize(self, obj: T) -> T:
        for name in obj.date_fields:
            setattr(obj, name, as_date(getattr(obj, name)))
        for name in obj.datetime_fields:
            value = getattr(obj, name, None)
            if value is not None:
                setattr(obj, name, as_datetime(value))
        for name in obj.float_fields:
            value = getattr(obj, name, None)
            if value is not None:
                setattr(obj, name, float(value))
        return obj

    def insert(self, obj: T) -> T:
        if obj.id is None:
            obj.id = next_id(obj.collection)
        if hasattr(obj, "created_at") and getattr(obj, "created_at") is None:
            setattr(obj, "created_at", utcnow())
        self._normalize(obj)
        payload = obj.to_mongo()
        self.collection(type(obj)).insert_one(payload)
        sync_counter(obj.collection, obj.id)
        return obj

    def save(self, obj: T) -> T:
        if obj.id is None:
            return self.insert(obj)
        self._normalize(obj)
        payload = obj.to_mongo()
        payload.pop("_id", None)
        self.collection(type(obj)).replace_one({"_id": obj.id}, {"_id": obj.id, **payload})
        return obj

    def delete(self, obj: Document) -> None:
        if obj.id is None:
            return
        self.collection(type(obj)).delete_one({"_id": obj.id})

    def delete_many(self, model: type[Document], query: dict[str, Any] | None = None) -> int:
        result = self.collection(model).delete_many(query or {})
        return int(result.deleted_count)

    def update_many(self, model: type[Document], query: dict[str, Any], update: dict[str, Any]) -> int:
        result = self.collection(model).update_many(query, update)
        return int(result.modified_count)


store = Store(mongo_db)


def next_id(collection_name: str) -> int:
    doc = mongo_db.counters.find_one_and_update(
        {"_id": collection_name},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return int(doc["seq"])


def sync_counter(collection_name: str, item_id: int) -> None:
    mongo_db.counters.update_one(
        {"_id": collection_name},
        {"$max": {"seq": int(item_id)}},
        upsert=True,
    )


def get_db() -> Generator[Store, None, None]:
    """Yield the shared MongoDB store. PyMongo clients are thread-safe."""
    yield store


def _ensure_indexes() -> None:
    mongo_db.users.create_index("email", unique=True)
    mongo_db.vehicles.create_index("license_plate", unique=True)
    mongo_db.vehicles.create_index("user_id")
    mongo_db.service_packages.create_index("category")
    mongo_db.bookings.create_index("user_id")
    mongo_db.bookings.create_index("vehicle_id")
    mongo_db.bookings.create_index("center_id")
    mongo_db.bookings.create_index("package_id")
    mongo_db.bookings.create_index("scheduled_date")
    mongo_db.bookings.create_index("status")
    mongo_db.bookings.create_index(
        [("center_id", ASCENDING), ("scheduled_date", ASCENDING), ("time_slot", ASCENDING)]
    )
    mongo_db.ai_recommendations.create_index("vehicle_id")
    mongo_db.ai_recommendations.create_index([("created_at", DESCENDING)])
    mongo_db.notifications.create_index("user_id")
    mongo_db.notifications.create_index("booking_id")
    mongo_db.notifications.create_index([("created_at", DESCENDING)])


def _json_list(value: Any) -> list[Any]:
    if value is None or value == "":
        return []
    if isinstance(value, list):
        return value
    if isinstance(value, str):
        parsed = json.loads(value)
        return parsed if isinstance(parsed, list) else []
    return []


def _sqlite_rows(conn: sqlite3.Connection, table: str) -> list[sqlite3.Row]:
    try:
        return list(conn.execute(f"SELECT * FROM {table}"))
    except sqlite3.Error:
        return []


def import_sqlite_if_empty() -> None:
    """Copy existing SQLite rows into MongoDB once, preserving integer IDs."""
    if not SQLITE_PATH.exists():
        return
    if store.count(User) > 0:
        return

    conn = sqlite3.connect(SQLITE_PATH)
    conn.row_factory = sqlite3.Row
    try:
        users = _sqlite_rows(conn, "users")
        if not users:
            return

        for row in users:
            store.insert(
                User(
                    id=int(row["id"]),
                    name=row["name"],
                    email=row["email"],
                    password_hash=row["password_hash"],
                    phone=row["phone"],
                    role=row["role"],
                    created_at=row["created_at"],
                )
            )
        for row in _sqlite_rows(conn, "vehicles"):
            store.insert(
                Vehicle(
                    id=int(row["id"]),
                    user_id=int(row["user_id"]),
                    make=row["make"],
                    model=row["model"],
                    year=int(row["year"]),
                    license_plate=row["license_plate"],
                    current_mileage_km=int(row["current_mileage_km"] or 0),
                    driving_habit=row["driving_habit"] or "mixed",
                    last_service_date=row["last_service_date"],
                    last_service_mileage_km=row["last_service_mileage_km"],
                    service_history_notes=row["service_history_notes"],
                )
            )
        for row in _sqlite_rows(conn, "service_packages"):
            store.insert(
                ServicePackage(
                    id=int(row["id"]),
                    name=row["name"],
                    category=row["category"],
                    description=row["description"],
                    base_price=float(row["base_price"]),
                    duration_mins=int(row["duration_mins"]),
                    recommended_interval_km=row["recommended_interval_km"],
                    included_items=_json_list(row["included_items"]),
                )
            )
        for row in _sqlite_rows(conn, "service_centers"):
            store.insert(
                ServiceCenter(
                    id=int(row["id"]),
                    name=row["name"],
                    address=row["address"],
                    phone=row["phone"],
                    latitude=float(row["latitude"]),
                    longitude=float(row["longitude"]),
                    max_slots_per_hour=int(row["max_slots_per_hour"] or 3),
                    rating=float(row["rating"] or 0),
                )
            )
        for row in _sqlite_rows(conn, "bookings"):
            store.insert(
                Booking(
                    id=int(row["id"]),
                    user_id=int(row["user_id"]),
                    vehicle_id=int(row["vehicle_id"]),
                    center_id=int(row["center_id"]),
                    package_id=int(row["package_id"]),
                    scheduled_date=row["scheduled_date"],
                    time_slot=row["time_slot"],
                    status=row["status"],
                    total_price=float(row["total_price"]),
                    notes=row["notes"],
                    created_at=row["created_at"],
                )
            )
        for row in _sqlite_rows(conn, "ai_recommendations"):
            store.insert(
                AIRecommendation(
                    id=int(row["id"]),
                    vehicle_id=int(row["vehicle_id"]),
                    mileage_at_request=int(row["mileage_at_request"]),
                    predicted_urgency=row["predicted_urgency"],
                    confidence_score=float(row["confidence_score"]),
                    recommended_package_ids=_json_list(row["recommended_package_ids"]),
                    predictive_alerts=_json_list(row["predictive_alerts"]),
                    explanation_text=row["explanation_text"],
                    engine_used=row["engine_used"],
                    created_at=row["created_at"],
                )
            )
        for row in _sqlite_rows(conn, "notifications"):
            store.insert(
                Notification(
                    id=int(row["id"]),
                    user_id=int(row["user_id"]),
                    booking_id=row["booking_id"],
                    type=row["type"],
                    title=row["title"],
                    message=row["message"],
                    is_read=bool(row["is_read"]),
                    created_at=row["created_at"],
                )
            )
    finally:
        conn.close()


def ping() -> None:
    try:
        client.admin.command("ping")
    except ServerSelectionTimeoutError as exc:
        target = MONGO_URL.split("@")[-1] if "@" in MONGO_URL else MONGO_URL
        raise RuntimeError(
            f"Could not connect to MongoDB ({target}). "
            "Start local MongoDB, or set MONGO_URL to the Atlas connection string "
            "and allow network access from 0.0.0.0/0."
        ) from exc


def init_db() -> None:
    """Connect to MongoDB, create indexes, and import SQLite data if needed."""
    ping()
    _ensure_indexes()
    import_sqlite_if_empty()


# Re-export DuplicateKeyError so routers can catch unique-index conflicts.
__all__ = [
    "DuplicateKeyError",
    "Store",
    "get_db",
    "init_db",
    "store",
]
