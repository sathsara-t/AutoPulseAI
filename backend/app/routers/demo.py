"""Public demo snapshot for the marketing homepage."""

from fastapi import APIRouter, Depends

from app.database import Store, get_db
from app.models import Booking, ServiceCenter, ServicePackage, User, Vehicle
from app.routers.bookings import attach_booking
from app.seed import CUSTOMER_EMAIL

router = APIRouter(prefix="/api/demo", tags=["demo"])

ACTIVE = ("booked", "checked_in", "in_progress", "quality_check", "ready")
STATUS_RANK = {
    "ready": 5,
    "quality_check": 4,
    "in_progress": 3,
    "checked_in": 2,
    "booked": 1,
}


@router.get("/snapshot")
def demo_snapshot(db: Store = Depends(get_db)) -> dict:
    customer = db.find_one(User, {"email": CUSTOMER_EMAIL})
    packages = db.find(ServicePackage, sort=[("id", 1)])
    centers = db.find(ServiceCenter, sort=[("name", 1)])

    vehicles = []
    bookings = []
    if customer:
        vehicles = db.find(Vehicle, {"user_id": customer.id}, sort=[("year", 1)])
        bookings = [
            attach_booking(db, item)
            for item in db.find(
                Booking,
                {"user_id": customer.id, "status": {"$in": list(ACTIVE)}},
            )
        ]
        bookings.sort(key=lambda item: STATUS_RANK.get(item.status, 0), reverse=True)

    featured = bookings[0] if bookings else None
    return {
        "customer_name": customer.name if customer else "Demo customer",
        "vehicle_count": len(vehicles),
        "package_count": len(packages),
        "center_count": len(centers),
        "open_bookings": len(bookings),
        "vehicles": [
            {
                "id": vehicle.id,
                "make": vehicle.make,
                "model": vehicle.model,
                "year": vehicle.year,
                "license_plate": vehicle.license_plate,
                "current_mileage_km": vehicle.current_mileage_km,
                "driving_habit": vehicle.driving_habit,
            }
            for vehicle in vehicles
        ],
        "featured_booking": None
        if featured is None
        else {
            "id": featured.id,
            "status": featured.status,
            "scheduled_date": featured.scheduled_date.isoformat(),
            "time_slot": featured.time_slot,
            "vehicle": f"{featured.vehicle.make} {featured.vehicle.model}" if featured.vehicle else None,
            "license_plate": featured.vehicle.license_plate if featured.vehicle else None,
            "package": featured.package.name if featured.package else None,
            "center": featured.center.name if featured.center else None,
        },
        "centers": [{"name": center.name, "rating": center.rating} for center in centers],
    }
