"""Workshop clock helpers. AutoPulse centers operate on Sri Lanka time."""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

COLOMBO = timezone(timedelta(hours=5, minutes=30))


def now_colombo() -> datetime:
    return datetime.now(COLOMBO)


def today_colombo() -> date:
    return now_colombo().date()
