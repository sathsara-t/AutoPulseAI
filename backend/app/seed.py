"""Idempotent demo data seeder."""

from __future__ import annotations

from datetime import date, timedelta

from app.services.clock import today_colombo

from app.auth import hash_password, verify_password
from app.database import Store, mongo_db
from app.models import (
    AIRecommendation,
    Booking,
    Notification,
    ServiceCenter,
    ServicePackage,
    User,
    Vehicle,
)

ADMIN_EMAIL = "admin@autopulse.lk"
ADMIN_PASSWORD = "admin123"
CUSTOMER_EMAIL = "kasun@autopulse.lk"
AQUA_PLATE = "WP CAB-1954"
CIVIC_PLATE = "WP CAD-2219"

PACKAGES = [
    {
        "name": "Express Oil & Filter Change",
        "category": "oil",
        "description": "Quick engine oil and filter replacement with a fluid top-up.",
        "base_price": 8900,
        "duration_mins": 40,
        "recommended_interval_km": 10000,
        "included_items": ["Engine oil", "Oil filter", "Fluid top-up", "Courtesy inspection"],
    },
    {
        "name": "Full Engine Tune-Up",
        "category": "tuneup",
        "description": "Spark plugs, air filter, throttle clean, and engine health scan.",
        "base_price": 18500,
        "duration_mins": 90,
        "recommended_interval_km": 20000,
        "included_items": ["Spark plugs", "Air filter", "Throttle clean", "OBD scan"],
    },
    {
        "name": "Brake & Suspension Inspection",
        "category": "brakes",
        "description": "Pad, rotor, bushing, and shock inspection with a written wear report.",
        "base_price": 12500,
        "duration_mins": 75,
        "recommended_interval_km": 20000,
        "included_items": ["Pad measurement", "Rotor check", "Bushing inspection", "Shock test"],
    },
    {
        "name": "Tire Rotation & Alignment",
        "category": "tires",
        "description": "Rotate all four tires, set pressures, and correct wheel alignment.",
        "base_price": 9800,
        "duration_mins": 60,
        "recommended_interval_km": 10000,
        "included_items": ["Rotation", "Pressure set", "Alignment", "Tread report"],
    },
    {
        "name": "Comprehensive 40,000 km Major Service",
        "category": "major",
        "description": "Major interval service covering fluids, filters, brakes, and a full inspection.",
        "base_price": 42000,
        "duration_mins": 180,
        "recommended_interval_km": 40000,
        "included_items": ["Oil and filters", "Brake inspection", "Coolant check", "Full report"],
    },
    {
        "name": "AC & Hybrid Cooling Service",
        "category": "hybrid",
        "description": "Cabin AC performance check plus hybrid battery cooling-system inspection.",
        "base_price": 16500,
        "duration_mins": 80,
        "recommended_interval_km": 20000,
        "included_items": ["AC performance test", "Cabin filter", "Hybrid cooling fan check", "Battery vent clean"],
    },
]

CENTERS = [
    {
        "name": "AutoPulse Kollupitiya",
        "address": "215 Galle Road, Colombo 03 (Kollupitiya)",
        "phone": "+94 11 257 3101",
        "latitude": 6.9108,
        "longitude": 79.8496,
        "max_slots_per_hour": 3,
        "rating": 4.8,
    },
    {
        "name": "AutoPulse Nugegoda",
        "address": "128 High Level Road, Nugegoda",
        "phone": "+94 11 281 4402",
        "latitude": 6.8649,
        "longitude": 79.8997,
        "max_slots_per_hour": 4,
        "rating": 4.6,
    },
    {
        "name": "AutoPulse Rajagiriya",
        "address": "346 Kotte Road, Rajagiriya",
        "phone": "+94 11 286 5503",
        "latitude": 6.9094,
        "longitude": 79.8943,
        "max_slots_per_hour": 3,
        "rating": 4.7,
    },
    {
        "name": "AutoPulse Dehiwala",
        "address": "88 Galle Road, Dehiwala",
        "phone": "+94 11 273 6604",
        "latitude": 6.8511,
        "longitude": 79.8653,
        "max_slots_per_hour": 3,
        "rating": 4.5,
    },
    {
        "name": "AutoPulse Malabe",
        "address": "410 New Kandy Road, Malabe",
        "phone": "+94 11 241 7705",
        "latitude": 6.9061,
        "longitude": 79.9547,
        "max_slots_per_hour": 2,
        "rating": 4.4,
    },
]


def _months_ago(months: int) -> date:
    today = today_colombo()
    month = today.month - months
    year = today.year
    while month <= 0:
        month += 12
        year -= 1
    day = min(today.day, 28)
    return date(year, month, day)


def _reset_demo_data(db: Store) -> None:
    db.delete_many(Notification)
    db.delete_many(AIRecommendation)
    db.delete_many(Booking)
    db.delete_many(Vehicle)
    db.delete_many(ServicePackage)
    db.delete_many(ServiceCenter)
    db.delete_many(User)
    mongo_db.counters.delete_many({})


def _canonical_demo_ready(db: Store) -> bool:
    admin = db.find_one(User, {"email": ADMIN_EMAIL})
    customer = db.find_one(User, {"email": CUSTOMER_EMAIL})
    packages = {row.name for row in db.find(ServicePackage)}
    centers = {row.name for row in db.find(ServiceCenter)}
    vehicles = {row.license_plate for row in db.find(Vehicle)}
    booking_statuses = {row.status for row in db.find(Booking)}
    return bool(
        admin
        and customer
        and packages == {item["name"] for item in PACKAGES}
        and centers == {item["name"] for item in CENTERS}
        and {AQUA_PLATE, CIVIC_PLATE}.issubset(vehicles)
        and {"in_progress", "booked", "completed"}.issubset(booking_statuses)
    )


def ensure_admin_account(db: Store) -> None:
    admin = db.find_one(User, {"email": ADMIN_EMAIL})
    if admin is None:
        admin = User(
            name="AutoPulse Admin",
            email=ADMIN_EMAIL,
            password_hash=hash_password(ADMIN_PASSWORD),
            phone="+94 77 000 0001",
            role="admin",
        )
        db.insert(admin)
        return

    admin.role = "admin"
    admin.name = admin.name or "AutoPulse Admin"
    if not verify_password(ADMIN_PASSWORD, admin.password_hash):
        admin.password_hash = hash_password(ADMIN_PASSWORD)
    db.save(admin)


def seed_if_needed(db: Store) -> None:
    if _canonical_demo_ready(db):
        ensure_admin_account(db)
        return

    _reset_demo_data(db)

    admin = db.insert(
        User(
            name="AutoPulse Admin",
            email=ADMIN_EMAIL,
            password_hash=hash_password(ADMIN_PASSWORD),
            phone="+94 77 000 0001",
            role="admin",
        )
    )
    customer = db.insert(
        User(
            name="Kasun Perera",
            email=CUSTOMER_EMAIL,
            password_hash=hash_password("User123!"),
            phone="+94 77 123 4567",
            role="customer",
        )
    )
    _ = admin

    aqua = db.insert(
        Vehicle(
            user_id=customer.id,
            make="Toyota",
            model="Aqua",
            year=2019,
            license_plate=AQUA_PLATE,
            current_mileage_km=68500,
            driving_habit="city",
            last_service_date=_months_ago(9),
            last_service_mileage_km=59000,
            service_history_notes=(
                "Daily Colombo city driving. Hybrid battery cooling fan is noisy in traffic. "
                "Front brakes squeal when stopping. AC weaker at idle."
            ),
        )
    )
    civic = db.insert(
        Vehicle(
            user_id=customer.id,
            make="Honda",
            model="Civic",
            year=2021,
            license_plate=CIVIC_PLATE,
            current_mileage_km=24200,
            driving_habit="highway",
            last_service_date=_months_ago(3),
            last_service_mileage_km=22000,
            service_history_notes="Mostly highway commuting. Last service was routine and no warnings.",
        )
    )
    for item in PACKAGES:
        db.insert(ServicePackage(**item))
    for item in CENTERS:
        db.insert(ServiceCenter(**item))

    packages = {pkg.name: pkg for pkg in db.find(ServicePackage)}
    centers = {center.name: center for center in db.find(ServiceCenter)}

    bookings = [
        db.insert(
            Booking(
                user_id=customer.id,
                vehicle_id=aqua.id,
                center_id=centers["AutoPulse Kollupitiya"].id,
                package_id=packages["Brake & Suspension Inspection"].id,
                package_ids=[packages["Brake & Suspension Inspection"].id],
                scheduled_date=today_colombo(),
                time_slot="10:00",
                status="in_progress",
                total_price=packages["Brake & Suspension Inspection"].base_price,
                notes="Please inspect hybrid cooling and front brake squeal.",
            )
        ),
        db.insert(
            Booking(
                user_id=customer.id,
                vehicle_id=civic.id,
                center_id=centers["AutoPulse Nugegoda"].id,
                package_id=packages["Express Oil & Filter Change"].id,
                package_ids=[packages["Express Oil & Filter Change"].id],
                scheduled_date=today_colombo() + timedelta(days=2),
                time_slot="14:00",
                status="booked",
                total_price=packages["Express Oil & Filter Change"].base_price,
                notes="Routine oil service before a highway trip.",
            )
        ),
        db.insert(
            Booking(
                user_id=customer.id,
                vehicle_id=civic.id,
                center_id=centers["AutoPulse Rajagiriya"].id,
                package_id=packages["Tire Rotation & Alignment"].id,
                package_ids=[packages["Tire Rotation & Alignment"].id],
                scheduled_date=today_colombo() - timedelta(days=12),
                time_slot="09:00",
                status="completed",
                total_price=packages["Tire Rotation & Alignment"].base_price,
                notes="Completed alignment after uneven highway wear.",
            )
        ),
    ]

    db.insert(
        Notification(
            user_id=customer.id,
            booking_id=bookings[0].id,
            type="status_update",
            title="Service in progress",
            message="Your Toyota Aqua is now in the bay at AutoPulse Kollupitiya.",
            is_read=False,
        )
    )
    db.insert(
        Notification(
            user_id=customer.id,
            booking_id=bookings[1].id,
            type="reminder",
            title="Upcoming service reminder",
            message="Your Honda Civic is booked in 2 days at 14:00 at AutoPulse Nugegoda.",
            is_read=False,
        )
    )
    db.insert(
        Notification(
            user_id=customer.id,
            booking_id=None,
            type="predictive_alert",
            title="Hybrid battery and brake check advised",
            message="At 68,500 km with city driving, the Aqua is due for a hybrid cooling and brake inspection.",
            is_read=False,
        )
    )
