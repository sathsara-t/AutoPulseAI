# Sprint Plans

**Product:** AutoPulse AI  
**Team:** AutoPulse  
**Team size:** 10 members  
**Project start:** 15 December 2026  
**Cadence:** Two sprints, one week each

Replace role labels with real member names before submission.

## Release timeline

| Sprint | Dates | Goal |
| --- | --- | --- |
| Sprint 1 | 15 Dec 2026 – 21 Dec 2026 | Customers can register, save cars, and book a service slot |
| Sprint 2 | 22 Dec 2026 – 28 Dec 2026 | AI recommendations, live updates, admin control, and bonus location features |

---

## Sprint 1 plan

**Sprint goal:** Deliver the core booking path from account creation to a confirmed appointment.

**Sprint backlog items:** US-01, US-02, US-03, US-04, US-05, US-06, US-07

### Tasks, owners, and timeline

| Day | Task | Owner | Stories | Done when |
| --- | --- | --- | --- | --- |
| 15 Dec | Create repository structure, FastAPI app, SQLite models, seed data, React app, and shared layout | Developer 1, Developer 3, Developer 4, Developer 8 | US-01, US-05, US-07 | API and frontend both start |
| 16 Dec | Implement register, login, password hashing, JWT auth, and customer dashboard | Developer 1, Developer 3 | US-01, US-02, US-07 | New accounts can sign in and reach the dashboard |
| 17 Dec | Build vehicle APIs and My Garage add/edit/mileage/delete | Developer 2, Developer 3 | US-03, US-04 | A customer can save a car profile |
| 18 Dec | Add package catalog and hourly slot availability | Developer 2 | US-05, US-06 | Open and full slots are returned correctly |
| 19 Dec | Build Book Service form and confirm booking | Developer 4 | US-06 | A customer can book an open slot |
| 20 Dec | Integration testing of register, garage, and booking; fix blocking defects | Developer 8, Scrum Master | US-01 to US-07 | Demo path works end to end |
| 21 Dec | Sprint 1 review and retrospective | Whole team | — | Review notes and retrospective recorded |

### Sprint 1 capacity

| Role | Focus |
| --- | --- |
| Product Owner | Confirm story priority and accept the booking demo |
| Scrum Master | Daily stand-ups, remove blockers, run review |
| Developer 1 | Database, auth, API foundation |
| Developer 2 | Vehicles, packages, slots, bookings API |
| Developer 3 | Login, garage, customer dashboard |
| Developer 4 | Booking screen and layout |
| Developer 5 | Prepare dataset and model design for Sprint 2 |
| Developer 6 | Draft AI Advisor wireframes and documentation outline |
| Developer 7 | Draft notification and admin acceptance checks |
| Developer 8 | Test cases, seed checks, bug reports |

### Sprint 1 review demo

1. Create a customer account.
2. Sign in.
3. Add a vehicle in My Garage.
4. Book an open time slot.
5. Show the appointment on the customer dashboard.

---

## Sprint 2 plan

**Sprint goal:** Add AI recommendations, notifications, live workshop tracking, and the admin dashboard.

**Sprint backlog items:** US-08, US-09, US-10, US-11, US-12, US-13, US-15

### Tasks, owners, and timeline

| Day | Task | Owner | Stories | Done when |
| --- | --- | --- | --- | --- |
| 22 Dec | Generate dataset, train models, and build recommendation API | Developer 1, Developer 5 | US-08 | `/api/ai/recommend/{vehicle_id}` returns packages and explanation |
| 23 Dec | Build AI Advisor page and add reminder, status, and predictive notifications | Developer 6, Developer 7 | US-08, US-09, US-13 | Customer can run AI and see notifications |
| 24 Dec | Add WebSocket live status updates and admin dashboard | Developer 1, Developer 4, Developer 7 | US-10, US-11 | Admin can update status and the customer dashboard refreshes live |
| 25 Dec | Add GPS / Colombo nearby-center ranking, map, homepage, and logo | Developer 3, Developer 4 | US-12, US-15 | Centers are sorted by distance and visitors can start registration |
| 26 Dec | End-to-end test: AI, booking, live tracker, admin | Developer 8, Scrum Master | US-08 to US-13 | Viva demo path is stable |
| 27 Dec | Write AI documentation, freeze demo data, and rehearse the viva | Developer 5, Developer 6, Product Owner | US-08 | Demo script can be completed in 15 minutes |
| 28 Dec | Sprint 2 review and retrospective | Whole team | — | Review notes and retrospective recorded |

### Sprint 2 capacity

| Role | Focus |
| --- | --- |
| Product Owner | Accept AI explanations and live-status demo |
| Scrum Master | Track remaining backlog and viva readiness |
| Developer 1 | AI API, WebSocket, booking status updates |
| Developer 2 | Booking and slot regression support |
| Developer 3 | Homepage, garage polish, customer dashboard |
| Developer 4 | Map booking, admin UI, homepage layout |
| Developer 5 | Model training and recommendation logic |
| Developer 6 | AI Advisor page and AI documentation |
| Developer 7 | Notifications, live updates, admin operations |
| Developer 8 | Regression tests, demo data, viva support |

### Sprint 2 review demo

1. Sign in as the demo customer and open AI Advisor.
2. Run a recommendation and read the explanation and alerts.
3. Book a recommended package at a nearby center.
4. Sign in as admin and move the booking through workshop statuses.
5. Show the customer dashboard updating live.
6. Show predictive alerts after a mileage update.

## Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| One-week sprints leave little recovery time | Keep each sprint goal small and test on day 6 |
| LLM API key is unavailable during the viva | Default engine is the local scikit-learn fallback |
| Browser blocks GPS | Booking page can use Colombo City Center |
| A new account has no vehicles | Book Service asks the customer to add a car first |
| Full time slot | Slot list disables full hours and the API returns HTTP 409 |
| Ten members create overlapping work | Scrum Master assigns one owner per task and uses daily stand-ups to split blockers |
