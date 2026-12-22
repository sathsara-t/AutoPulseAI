"""Hybrid ML + LLM (Gemini/Ollama) recommender with a deterministic fallback."""

from __future__ import annotations

import json
import os
from datetime import date
from pathlib import Path
from typing import Any

import httpx
import joblib
import pandas as pd
from dotenv import load_dotenv

from ai_engine.generate_dataset import HABIT_CODE
from ai_engine import train_model
from ai_engine.train_model import ensure_trained

ROOT = Path(__file__).resolve().parent
BACKEND_ENV = ROOT.parent / "backend" / ".env"
load_dotenv(BACKEND_ENV)
load_dotenv(ROOT.parent / ".env")

PREDICTIVE_HORIZON_KM = 2000

CATEGORY_INTERVALS = {
    "oil": 10000,
    "tuneup": 20000,
    "brakes": 20000,
    "tires": 10000,
    "major": 40000,
    "hybrid": 20000,
}


def load_metrics() -> dict[str, Any]:
    ensure_trained()
    return json.loads(train_model.METRICS_PATH.read_text(encoding="utf-8"))


def _load_bundle() -> dict[str, Any]:
    ensure_trained()
    return joblib.load(train_model.MODEL_PATH)


def vehicle_age(year: int) -> int:
    return max(0, date.today().year - int(year))


def months_between(last_service: date | None) -> int:
    if last_service is None:
        return 18
    today = date.today()
    return max(0, (today.year - last_service.year) * 12 + (today.month - last_service.month))


def build_feature_row(payload: dict[str, Any]) -> dict[str, Any]:
    habit = str(payload.get("driving_habit") or "mixed").lower()
    return {
        "vehicle_age": vehicle_age(int(payload["year"])),
        "current_mileage_km": int(payload["current_mileage_km"]),
        "km_since_last_service": int(payload["km_since_last_service"]),
        "months_since_last_service": int(payload["months_since_last_service"]),
        "driving_habit_code": HABIT_CODE.get(habit, 1),
    }


def run_ml(payload: dict[str, Any]) -> dict[str, Any]:
    bundle = _load_bundle()
    row = build_feature_row(payload)
    frame = pd.DataFrame([row], columns=bundle["feature_names"])
    urgency_model = bundle["urgency_model"]
    category_model = bundle["category_model"]

    predicted = str(urgency_model.predict(frame)[0])
    probabilities = urgency_model.predict_proba(frame)[0]
    class_index = list(urgency_model.classes_).index(predicted)
    confidence = float(probabilities[class_index])
    category_flags = category_model.predict(frame)[0]
    categories = [
        name
        for name, flag in zip(bundle["category_names"], category_flags, strict=True)
        if int(flag) == 1
    ]
    if not categories:
        categories = ["oil"]

    metrics = load_metrics()
    return {
        "urgency": predicted,
        "confidence_score": round(confidence, 4),
        "service_categories": categories,
        "feature_weights": metrics.get("feature_importances", {}),
        "feature_row": row,
    }


def _wear_alerts(payload: dict[str, Any], packages: list[dict[str, Any]]) -> list[dict[str, Any]]:
    km_since = int(payload["km_since_last_service"])
    mileage = int(payload["current_mileage_km"])
    alerts: list[dict[str, Any]] = []
    for package in packages:
        interval = int(package.get("recommended_interval_km") or 0)
        if interval <= 0:
            continue
        remaining = interval - km_since
        if 0 < remaining <= PREDICTIVE_HORIZON_KM:
            alerts.append(
                {
                    "package_id": package["id"],
                    "item": package["name"],
                    "category": package["category"],
                    "km_remaining": remaining,
                    "due_at_km": mileage + remaining,
                    "severity": "upcoming",
                    "message": (
                        f"{package['name']} is due in about {remaining:,} km "
                        f"(around {mileage + remaining:,} km)."
                    ),
                }
            )
        elif remaining <= 0:
            overdue = abs(remaining)
            alerts.append(
                {
                    "package_id": package["id"],
                    "item": package["name"],
                    "category": package["category"],
                    "km_remaining": remaining,
                    "due_at_km": mileage - overdue,
                    "severity": "overdue" if overdue > 0 else "due",
                    "message": (
                        f"{package['name']} is overdue by {overdue:,} km."
                        if overdue
                        else f"{package['name']} is due now."
                    ),
                }
            )
    notes = str(payload.get("service_history_notes") or "").lower()
    make_model = f"{payload.get('make', '')} {payload.get('model', '')}".lower()
    if "brake" in notes or (payload.get("driving_habit") == "city" and mileage >= 65000):
        brake_pkg = next((pkg for pkg in packages if pkg["category"] == "brakes"), None)
        if brake_pkg:
            alerts.append(
                {
                    "package_id": brake_pkg["id"],
                    "item": brake_pkg["name"],
                    "category": "brakes",
                    "km_remaining": 0,
                    "due_at_km": mileage,
                    "severity": "due",
                    "message": "Brake and suspension check is advised from the current wear notes and city mileage.",
                }
            )
    if "hybrid" in notes or "hybrid" in make_model or "aqua" in make_model:
        hybrid_pkg = next((pkg for pkg in packages if pkg["category"] == "hybrid"), None)
        if hybrid_pkg:
            alerts.append(
                {
                    "package_id": hybrid_pkg["id"],
                    "item": hybrid_pkg["name"],
                    "category": "hybrid",
                    "km_remaining": 500,
                    "due_at_km": mileage + 500,
                    "severity": "upcoming",
                    "message": "Hybrid battery cooling check is due within the next 2,000 km.",
                }
            )
    alerts.sort(key=lambda item: item["km_remaining"])
    return alerts[:6]


def _select_packages(
    ml: dict[str, Any],
    payload: dict[str, Any],
    packages: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    categories = set(ml["service_categories"])
    km_since = int(payload["km_since_last_service"])
    scored: list[tuple[int, dict[str, Any]]] = []
    for package in packages:
        score = 0
        if package["category"] in categories:
            score += 5
        interval = int(package.get("recommended_interval_km") or 0)
        if interval and km_since >= interval:
            score += 4
        elif interval and interval - km_since <= PREDICTIVE_HORIZON_KM:
            score += 2
        notes = str(payload.get("service_history_notes") or "").lower()
        if ml["urgency"] == "high" and package["category"] in {"brakes", "hybrid", "oil", "major"}:
            score += 2
        if "brake" in notes and package["category"] == "brakes":
            score += 3
        if ("hybrid" in notes or "aqua" in str(payload.get("model", "")).lower()) and package["category"] == "hybrid":
            score += 3
        if score:
            scored.append((score, package))
    scored.sort(key=lambda item: (-item[0], item[1]["base_price"]))
    selected = [item[1] for item in scored[:3]]
    if not selected and packages:
        oil = next((pkg for pkg in packages if pkg["category"] == "oil"), packages[0])
        selected = [oil]
    return selected


def _fallback_explanation(
    payload: dict[str, Any],
    ml: dict[str, Any],
    selected: list[dict[str, Any]],
    alerts: list[dict[str, Any]],
) -> str:
    names = ", ".join(pkg["name"] for pkg in selected) or "a general inspection"
    habit = payload.get("driving_habit", "mixed")
    mileage = int(payload["current_mileage_km"])
    km_since = int(payload["km_since_last_service"])
    months = int(payload["months_since_last_service"])
    notes = (payload.get("service_history_notes") or "").strip()
    alert_bit = ""
    if alerts:
        alert_bit = " " + alerts[0]["message"]
    note_bit = f" Service notes mention: {notes}." if notes else ""
    return (
        f"At {mileage:,} km with mostly {habit} driving, {names} should be booked soon. "
        f"It has been {km_since:,} km and {months} months since the last service, "
        f"and the model rates urgency as {ml['urgency']} "
        f"({ml['confidence_score']:.0%} confidence).{alert_bit}{note_bit}"
    )


def _llm_prompt(
    payload: dict[str, Any],
    ml: dict[str, Any],
    packages: list[dict[str, Any]],
    selected: list[dict[str, Any]],
    alerts: list[dict[str, Any]],
) -> str:
    catalog = [
        {
            "id": pkg["id"],
            "name": pkg["name"],
            "category": pkg["category"],
            "interval_km": pkg.get("recommended_interval_km"),
        }
        for pkg in packages
    ]
    return (
        "You are an automotive service advisor. Return STRICT JSON only with keys "
        "package_ids (array of 1-3 integers from the catalog), explanation (plain English, "
        "2-4 sentences), and alerts (array of objects with item, km_remaining, message, severity). "
        "Use only catalog package ids. Prefer overdue or soon-due work.\n"
        f"VEHICLE: {json.dumps(payload)}\n"
        f"ML: {json.dumps({k: ml[k] for k in ('urgency', 'confidence_score', 'service_categories', 'feature_weights')})}\n"
        f"CATALOG: {json.dumps(catalog)}\n"
        f"RULE_SELECTED_IDS: {json.dumps([pkg['id'] for pkg in selected])}\n"
        f"RULE_ALERTS: {json.dumps(alerts)}\n"
    )


def _parse_llm_json(text: str) -> dict[str, Any] | None:
    raw = text.strip()
    if raw.startswith("```"):
        raw = raw.strip("`")
        raw = raw.replace("json", "", 1).strip()
    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        start = raw.find("{")
        end = raw.rfind("}")
        if start == -1 or end == -1:
            return None
        try:
            data = json.loads(raw[start : end + 1])
        except json.JSONDecodeError:
            return None
    if not isinstance(data, dict):
        return None
    return data


def _call_gemini(prompt: str) -> str | None:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None
    try:
        from google import genai

        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model=os.getenv("GEMINI_MODEL", "gemini-2.0-flash"),
            contents=prompt,
        )
        return getattr(response, "text", None)
    except Exception:
        return None


def _call_ollama(prompt: str) -> str | None:
    base = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434").rstrip("/")
    model = os.getenv("OLLAMA_MODEL", "llama3.2")
    try:
        response = httpx.post(
            f"{base}/api/generate",
            json={"model": model, "prompt": prompt, "stream": False, "format": "json"},
            timeout=20.0,
        )
        response.raise_for_status()
        return response.json().get("response")
    except Exception:
        return None


def _apply_llm_selection(
    parsed: dict[str, Any],
    packages: list[dict[str, Any]],
    fallback_selected: list[dict[str, Any]],
    fallback_alerts: list[dict[str, Any]],
    fallback_explanation: str,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], str]:
    by_id = {int(pkg["id"]): pkg for pkg in packages}
    ids = parsed.get("package_ids") or []
    selected = [by_id[int(pid)] for pid in ids if int(pid) in by_id][:3]
    if not selected:
        selected = fallback_selected
    alerts = parsed.get("alerts") if isinstance(parsed.get("alerts"), list) else fallback_alerts
    explanation = str(parsed.get("explanation") or fallback_explanation).strip() or fallback_explanation
    return selected, alerts, explanation


def recommend(payload: dict[str, Any], packages: list[dict[str, Any]]) -> dict[str, Any]:
    ml = run_ml(payload)
    selected = _select_packages(ml, payload, packages)
    alerts = _wear_alerts(payload, packages)
    explanation = _fallback_explanation(payload, ml, selected, alerts)
    engine_used = "ml_rule_fallback"
    provider = os.getenv("AI_PROVIDER", "fallback").strip().lower()

    prompt = _llm_prompt(payload, ml, packages, selected, alerts)
    llm_text = None
    if provider == "gemini":
        llm_text = _call_gemini(prompt)
        if llm_text:
            engine_used = "hybrid_gemini"
    elif provider == "ollama":
        llm_text = _call_ollama(prompt)
        if llm_text:
            engine_used = "hybrid_ollama"

    if llm_text:
        parsed = _parse_llm_json(llm_text)
        if parsed:
            selected, alerts, explanation = _apply_llm_selection(
                parsed, packages, selected, alerts, explanation
            )
        else:
            engine_used = "ml_rule_fallback"

    return {
        "predicted_urgency": ml["urgency"],
        "confidence_score": ml["confidence_score"],
        "service_categories": ml["service_categories"],
        "feature_weights": ml["feature_weights"],
        "recommended_packages": selected,
        "recommended_package_ids": [pkg["id"] for pkg in selected],
        "predictive_alerts": alerts,
        "explanation_text": explanation,
        "engine_used": engine_used,
        "mileage_at_request": int(payload["current_mileage_km"]),
        "input_factors": payload,
    }
