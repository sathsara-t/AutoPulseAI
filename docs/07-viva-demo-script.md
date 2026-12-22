# 15-Minute Viva Demo Script

**Product:** AutoPulse AI  
**Team:** AutoPulse, 10 members  
**Project start:** 15 December 2026  
**Target length:** 15 minutes

Start the app with `start.bat`, or run the backend on port 8000 and the frontend on port 5173. Open [http://localhost:5173](http://localhost:5173).

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@autopulse.lk` | `admin123` |
| Seeded customer | `kasun@autopulse.lk` | `User123!` |

A newly created customer account also works, but that customer must add a vehicle before booking or AI analysis.

## Minute-by-minute plan

| Time | Speaker | What to show | Assignment point |
| --- | --- | --- | --- |
| 0:00–1:00 | Product Owner | Team name, 10 roles, start date 15 Dec 2026, and product goal | Scrum roles and scenario |
| 1:00–2:30 | Scrum Master | Backlog and two one-week sprints: 15–21 Dec, then 22–28 Dec | Agile process |
| 2:30–4:00 | Developer | Register a new account, then sign in | User registration |
| 4:00–5:30 | Developer | Add a car in My Garage with mileage and driving habit | Car profile management |
| 5:30–8:00 | Developer | Sign in as Kasun, run AI Advisor on Aqua and Civic | AI recommendations |
| 8:00–10:00 | Developer | Book a nearby center and open time slot | Service booking and GPS bonus |
| 10:00–12:00 | Developer | Admin updates status; customer dashboard changes live | Notifications and real-time updates |
| 12:00–13:30 | Developer | Admin customer directory and model health | Optional admin dashboard |
| 13:30–15:00 | Product Owner | Predictive alerts, limitations, and questions | Bonus alerts and viva Q&A |

## Suggested AI explanation

On the Aqua, point to mileage, city driving, and service notes. Then read the urgency, recommended packages, and predictive alerts.

On the Civic, show that lower highway mileage produces a lower-urgency routine recommendation.

Say clearly that the default engine is a local scikit-learn Random Forest plus rules, and that Gemini or Ollama can be enabled if available.

## Likely viva questions

**How does the AI decide?**  
It converts vehicle age, mileage, kilometres and months since last service, and driving habit into model features. The Random Forest predicts urgency and service categories. Rules then pick catalog packages and create alerts.

**What if the LLM is offline?**  
The system uses `ml_rule_fallback` and still returns packages and an explanation.

**How do nearby centers work?**  
The browser GPS or Colombo City Center is sent to the API. Distance is calculated with the Haversine formula and centers are sorted nearest first.

**How do live updates work?**  
When admin changes a booking status, the backend stores a notification and pushes a WebSocket event to that customer.

**What is still optional?**  
Voice booking is not implemented. Admin dashboard, GPS ranking, and predictive alerts are included.
