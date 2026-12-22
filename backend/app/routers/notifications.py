"""Notification inbox endpoints."""

from fastapi import APIRouter, Depends, HTTPException

from app.auth import get_current_user
from app.database import Store, get_db
from app.models import Notification, User
from app.schemas import NotificationOut

router = APIRouter(prefix="/api/notifications", tags=["notifications"])


@router.get("", response_model=list[NotificationOut])
def list_notifications(
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> list[Notification]:
    return db.find(Notification, {"user_id": user.id}, sort=[("created_at", -1)])


@router.patch("/{notification_id}/read", response_model=NotificationOut)
def mark_read(
    notification_id: int,
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> Notification:
    note = db.get(Notification, notification_id)
    if note is None or note.user_id != user.id:
        raise HTTPException(status_code=404, detail="Notification not found")
    note.is_read = True
    db.save(note)
    return note


@router.post("/read-all", response_model=list[NotificationOut])
def mark_all_read(
    user: User = Depends(get_current_user),
    db: Store = Depends(get_db),
) -> list[Notification]:
    db.update_many(Notification, {"user_id": user.id}, {"$set": {"is_read": True}})
    return db.find(Notification, {"user_id": user.id}, sort=[("created_at", -1)])
