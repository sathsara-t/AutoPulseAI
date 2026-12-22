"""FastAPI application entrypoint."""

from __future__ import annotations

import sys
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from app.auth import decode_token
from app.config import get_settings
from app.database import init_db, store
from app.models import User
from app.routers import admin, ai, auth, bookings, centers, demo, notifications, packages, vehicles
from app.seed import seed_if_needed
from app.websocket import manager

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from ai_engine.train_model import ensure_trained  # noqa: E402

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    seed_if_needed(store)
    try:
        ensure_trained()
    except Exception as exc:
        print(f"AI model setup skipped: {exc}")
    yield


app = FastAPI(title="AutoPulse AI", version="1.0.0", lifespan=lifespan)

origins = [item.strip() for item in settings.cors_origins.split(",") if item.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["http://localhost:5173"],
    allow_origin_regex=r"https://([a-z0-9-]+\.)*vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(vehicles.router)
app.include_router(packages.router)
app.include_router(centers.router)
app.include_router(bookings.router)
app.include_router(ai.router)
app.include_router(notifications.router)
app.include_router(admin.router)
app.include_router(demo.router)


@app.get("/")
def root() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "AutoPulse AI",
        "health": "/api/health",
        "docs": "/docs",
    }


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "AutoPulse AI", "database": "mongodb"}


@app.websocket("/ws/{user_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    user_id: int,
    token: str | None = Query(default=None),
) -> None:
    if not token:
        await websocket.close(code=4401)
        return
    try:
        payload = decode_token(token)
    except Exception:
        await websocket.close(code=4401)
        return
    if int(payload.get("sub", 0)) != user_id:
        await websocket.close(code=4403)
        return

    user = store.get(User, user_id)
    if user is None:
        await websocket.close(code=4404)
        return

    await manager.connect(user_id, websocket)
    try:
        await websocket.send_json({"event": "connected", "user_id": user_id})
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(user_id, websocket)
