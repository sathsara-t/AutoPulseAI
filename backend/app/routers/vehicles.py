"""Customer garage: add, edit, update mileage, and delete vehicles."""

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import get_current_user
from app.database import DuplicateKeyError, Store, get_db
from app.models import AIRecommendation, Booking, User, Vehicle
from app.schemas import MileageUpdate, VehicleCreate, VehicleOut, VehicleUpdate
from app.services.ai_service import generate_and_store

router = APIRouter(prefix="/api/vehicles", tags=["vehicles"])


def _owned_vehicle(db: Store, user: User, vehicle_id: int) -> Vehicle:
    vehicle = db.get(Vehicle, vehicle_id)
    if vehicle is None:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    if user.role != "admin" and vehicle.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not allowed to access this vehicle")
    return vehicle


@router.get("", response_model=list[VehicleOut])
def list_vehicles(user: User = Depends(get_current_user), db: Store = Depends(get_db)) -> list[Vehicle]:
    query = {} if user.role == "admin" else {"user_id": user.id}
    return db.find(Vehicle, query, sort=[("id", -1)])


@router.post("", response_model=VehicleOut, status_code=status.HTTP_201_CREATED)
def create_vehicle(
    payload: VehicleCreate,
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> Vehicle:
    plate = payload.license_plate.strip().upper()
    if db.find_one(Vehicle, {"license_plate": plate}):
        raise HTTPException(status_code=409, detail="License plate already registered")
    vehicle = Vehicle(user_id=user.id, **payload.model_dump())
    vehicle.license_plate = plate
    try:
        db.insert(vehicle)
    except DuplicateKeyError as exc:
        raise HTTPException(status_code=409, detail="License plate already registered") from exc
    return vehicle


@router.get("/{vehicle_id}", response_model=VehicleOut)
def get_vehicle(
    vehicle_id: int,
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> Vehicle:
    return _owned_vehicle(db, user, vehicle_id)


@router.put("/{vehicle_id}", response_model=VehicleOut)
def update_vehicle(
    vehicle_id: int,
    payload: VehicleUpdate,
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> Vehicle:
    vehicle = _owned_vehicle(db, user, vehicle_id)
    data = payload.model_dump(exclude_unset=True)
    mileage_changed = (
        "current_mileage_km" in data and data["current_mileage_km"] != vehicle.current_mileage_km
    )
    if "license_plate" in data and data["license_plate"]:
        plate = data["license_plate"].strip().upper()
        clash = db.find_one(Vehicle, {"license_plate": plate})
        if clash and clash.id != vehicle.id:
            raise HTTPException(status_code=409, detail="License plate already registered")
        data["license_plate"] = plate
    for key, value in data.items():
        setattr(vehicle, key, value)
    if mileage_changed:
        generate_and_store(db, vehicle, notify=True)
    db.save(vehicle)
    return vehicle


@router.patch("/{vehicle_id}/mileage", response_model=VehicleOut)
def update_mileage(
    vehicle_id: int,
    payload: MileageUpdate,
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> Vehicle:
    vehicle = _owned_vehicle(db, user, vehicle_id)
    if payload.current_mileage_km < vehicle.current_mileage_km:
        raise HTTPException(status_code=400, detail="Mileage cannot decrease")
    changed = payload.current_mileage_km != vehicle.current_mileage_km
    vehicle.current_mileage_km = payload.current_mileage_km
    if changed:
        generate_and_store(db, vehicle, notify=True)
    db.save(vehicle)
    return vehicle


@router.delete("/{vehicle_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_vehicle(
    vehicle_id: int,
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> None:
    vehicle = _owned_vehicle(db, user, vehicle_id)
    if db.count(Booking, {"vehicle_id": vehicle.id}):
        raise HTTPException(
            status_code=409,
            detail="Cannot delete a vehicle that has bookings. Cancel or complete them first.",
        )
    db.delete_many(AIRecommendation, {"vehicle_id": vehicle.id})
    db.delete(vehicle)
