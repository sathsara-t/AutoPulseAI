# Sprint 1 Retrospective Report

**Team:** AutoPulse  
**Team size:** 10 members  
**Sprint:** Sprint 1  
**Dates:** 15 Dec 2026 – 21 Dec 2026  
**Facilitator:** Scrum Master  
**Sprint goal:** Customers can register, save cars, and book a service slot

## Sprint outcome

Sprint 1 delivered the core customer path:

- account registration and login
- vehicle profile management in My Garage
- service package catalog
- hourly slot booking
- customer dashboard with vehicles and appointments

The sprint goal was met. AI recommendations, live workshop updates, and the admin dashboard were left for Sprint 2 as planned.

## What went well

- The Product Owner kept Sprint 1 limited to registration, garage, and booking, so the 10-member team finished a working demo.
- SQLite and seed data made local testing possible without an external database server.
- Splitting backend APIs, customer screens, and testing across separate developers let the larger team work in parallel after the data model was agreed.
- Daily stand-ups caught the empty-garage booking case early enough to plan a clearer Sprint 2 message.

## What did not go well

- With 10 members and only one week, some tasks waited on another pair because ownership was not clear on the first day.
- The first booking form assumed every customer already had a vehicle. A new account then saw an empty vehicle list.
- Slot rules were discussed late, which caused rework on date and time handling.
- Frontend and backend used different local URLs at first, so login calls failed until the Vite proxy was added.
- Some stories were marked done before the Product Owner had walked through the screen.

## What we learned

- A larger team needs one named owner per task, even when two people pair on the work.
- A booking story is not done until a newly registered user can complete it or is clearly told what to do next.
- API contracts should be written before the matching screen is built.
- Demo data needs both a customer with cars and a path for a brand-new customer.

## Action items for Sprint 2

| Action | Owner | Due |
| --- | --- | --- |
| Keep a written API contract for AI, notifications, and admin endpoints | Developer 1 | 22 Dec 2026 |
| Show a clear empty-garage message on Book Service | Developer 4 | 25 Dec 2026 |
| Add AI, notifications, live status, and admin to the Sprint 2 demo script | Product Owner | 22 Dec 2026 |
| Test the new-customer path, not only the seeded demo customer | Developer 8 | 26 Dec 2026 |
| Name one owner for every Sprint 2 task before development starts | Scrum Master | 22 Dec 2026 |
| Do not mark a story done until the sprint review walkthrough passes | Scrum Master | Each remaining day |

## Team feedback

- Stand-ups should stay short and mention blockers, not only completed tasks.
- The Product Owner should confirm acceptance criteria before development starts.
- Integration testing should happen before the last day of the sprint.
- Ten members should not all speak at length in every stand-up; each pair should send one update.

## Retrospective decision

Sprint 2 will start with AI and notifications, then add live tracking and admin updates. The team will keep the local fallback AI engine so the viva does not depend on an external API key.
