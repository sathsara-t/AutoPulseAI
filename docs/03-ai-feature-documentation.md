# AI Feature Documentation

**Product:** AutoPulse AI  
**Team:** AutoPulse, 10 members  
**Project start:** 15 December 2026  
**Feature:** Personalized service recommendations  
**Assignment requirement:** Use scikit-learn, TensorFlow, or an LLM to analyse car history or mileage and suggest service packages.

## Purpose

The AI Advisor recommends service packages from the customer’s vehicle profile. It uses:

- current mileage
- kilometres since last service
- months since last service
- driving habit: city, highway, or mixed
- vehicle age
- service history notes

The output includes urgency, recommended packages, predictive alerts, and a plain-English explanation.

Example style required by the assignment:

> Based on your car’s mileage, we recommend a full engine check-up and oil change.

AutoPulse produces a similar explanation, for example:

> At 68,500 km with mostly city driving, Brake & Suspension Inspection and AC & Hybrid Cooling Service should be booked soon.

## Where the code lives

| File | Role |
| --- | --- |
| `ai_engine/generate_dataset.py` | Creates a synthetic maintenance dataset |
| `ai_engine/train_model.py` | Trains and saves the scikit-learn models |
| `ai_engine/recommender.py` | Runs ML, rules, optional LLM, alerts, and explanation |
| `backend/app/services/ai_service.py` | Loads the vehicle, calls the engine, stores the result |
| `backend/app/routers/ai.py` | API endpoints for recommend, history, and metrics |
| `frontend/src/pages/AIAdvisor.jsx` | Customer screen for running a recommendation |
| `frontend/src/components/AICard.jsx` | Shows urgency, packages, alerts, and “How AI Decided” |

## Recommendation pipeline

1. The customer opens **AI Advisor** and selects a vehicle.
2. The frontend calls `POST /api/ai/recommend/{vehicle_id}`.
3. The backend checks that the signed-in user owns the vehicle.
4. Vehicle fields are converted into model inputs:
   - `vehicle_age`
   - `current_mileage_km`
   - `km_since_last_service`
   - `months_since_last_service`
   - `driving_habit_code` (`highway=0`, `mixed=1`, `city=2`)
5. The scikit-learn models predict urgency and likely service categories.
6. Package-selection rules combine the ML result with service intervals and history notes.
7. Predictive alerts are created for due or overdue work.
8. If `AI_PROVIDER` is `gemini` or `ollama` and the provider responds, the LLM may refine the selected packages and explanation.
9. If the LLM is unavailable, the system uses `ml_rule_fallback`.
10. The result is stored in `ai_recommendations` and shown on the AI Advisor page.

## Machine learning models

Two scikit-learn models are trained from `ai_engine/data/maintenance_dataset.csv`.

### Urgency model

- Algorithm: `RandomForestClassifier`
- Trees: 160
- Max depth: 10
- Target classes: `low`, `medium`, `high`

### Category model

- Algorithm: `MultiOutputClassifier` wrapping `RandomForestClassifier`
- Categories: oil, tune-up, brakes, tires, major, hybrid

### Training setup

- Dataset size: 1,000 synthetic rows
- Split: 80% train, 20% test
- Random state: 42
- Saved files:
  - `ai_engine/artifacts/model.joblib`
  - `ai_engine/artifacts/metrics.json`

### Current metrics

| Metric | Value |
| --- | --- |
| Urgency accuracy | 92.5% |
| Weighted F1-score | 92.55% |
| Category accuracy | 99.92% |
| Training rows | 800 |
| Test rows | 200 |

### Feature importance for urgency

| Feature | Importance |
| --- | --- |
| Kilometres since last service | 31.98% |
| Months since last service | 26.40% |
| Current mileage | 20.79% |
| Vehicle age | 13.34% |
| Driving habit | 7.49% |

These weights are shown on the admin model-health panel and in **How AI Decided**.

## Rule layer after the model

The model predicts urgency and categories. The rule layer then scores catalog packages:

- +5 if the package category was predicted by the model
- +4 if kilometres since last service have reached the package interval
- +2 if the package is due within the next 2,000 km
- extra score for high urgency, brake notes, or hybrid/Aqua vehicles

The top three packages are returned. If nothing scores, the oil-change package is used as a safe default.

## Predictive maintenance alerts

Alerts are generated when a package is:

- due within 2,000 km
- due now
- overdue

Extra alerts can be added from service notes or vehicle type. For example, city driving at high mileage can trigger a brake check, and a hybrid or Aqua can trigger a hybrid cooling check.

When mileage is updated in My Garage, the engine can store a new recommendation and send a predictive notification.

## Optional LLM layer

The assignment allows an LLM through an API or a local open-weight model.

| Setting | Behaviour |
| --- | --- |
| `AI_PROVIDER=fallback` | Local ML + rules only. This is the default for offline demos. |
| `AI_PROVIDER=gemini` | Sends the ML result and catalog to Google Gemini if `GEMINI_API_KEY` is set |
| `AI_PROVIDER=ollama` | Sends the same prompt to a local Ollama model |

The LLM must return JSON with package IDs from the catalog, an explanation, and alerts. Invalid or missing LLM output falls back to the local engine.

## What the customer sees

On **AI Advisor** the customer sees:

- predicted urgency: low, medium, or high
- model confidence
- explanation text
- up to three recommended packages with a **Book Recommended Package** button
- predictive alerts
- input factors and feature weights

## Demo vehicles

Use the seeded customer `kasun@autopulse.lk` for a viva comparison:

- Toyota Aqua, high city mileage: expect higher urgency and brake/hybrid alerts
- Honda Civic, lower highway mileage: expect a lower-urgency routine recommendation

A newly registered customer must add a vehicle before AI Advisor has a car to analyse.

## Limitations

- The training data is synthetic, not collected from a real workshop.
- Recommendations are decision support, not a mechanical diagnosis.
- Voice booking is not part of the AI feature.
- LLM output is optional and depends on Gemini or Ollama being available.
