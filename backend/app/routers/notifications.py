"""Notification inbox endpoints."""

from fastapi import APIRouter, Depends, HTTPException

from app.auth import get_current_user
from app.database import Store, get_db
from app.models import Notification, User
from app.schemas import NotificationOut
from app.services.notification_service import serialize_notification

router = APIRouter(prefix="/api/notifications", tags=["notifications"])


def _serialize_for_user(db: Store, user: User, notes: list[Notification]) -> list[dict]:
    include_details = user.role == "admin"
    return [serialize_notification(db, note, include_details=include_details) for note in notes]


@router.get("", response_model=list[NotificationOut])
def list_notifications(
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> list[dict]:
    notes = db.find(Notification, {"user_id": user.id}, sort=[("created_at", -1)])
    return _serialize_for_user(db, user, notes)


@router.patch("/{notification_id}/read", response_model=NotificationOut)
def mark_read(
    notification_id: int,
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> dict:
    note = db.get(Notification, notification_id)
    if note is None or note.user_id != user.id:
        raise HTTPException(status_code=404, detail="Notification not found")
    note.is_read = True
    db.save(note)
    return serialize_notification(db, note, include_details=user.role == "admin")


@router.post("/read-all", response_model=list[NotificationOut])
def mark_all_read(
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> list[dict]:
    db.update_many(Notification, {"user_id": user.id}, {"$set": {"is_read": True}})
    notes = db.find(Notification, {"user_id": user.id}, sort=[("created_at", -1)])
    return _serialize_for_user(db, user, notes)
