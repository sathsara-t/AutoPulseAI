# Team Roles and Scrum Events

**Team:** AutoPulse  
**Team size:** 10 members  
**Product:** AutoPulse AI  
**Project start:** 15 December 2026

Insert real names before submission.

## Team formation

| Member name | Scrum role | Main responsibility |
| --- | --- | --- |
| _[Name]_ | Product Owner | Backlog, priorities, acceptance, sprint goals |
| _[Name]_ | Scrum Master | Stand-ups, planning, reviews, retrospectives |
| _[Name]_ | Development Team | Backend architecture, database, authentication |
| _[Name]_ | Development Team | Vehicle, package, and booking APIs |
| _[Name]_ | Development Team | Customer frontend, garage, and dashboard |
| _[Name]_ | Development Team | Booking UI, maps, and homepage |
| _[Name]_ | Development Team | AI dataset, model training, and recommendation engine |
| _[Name]_ | Development Team | AI Advisor UI and AI documentation |
| _[Name]_ | Development Team | Notifications, WebSocket updates, admin dashboard |
| _[Name]_ | Development Team | Testing, seed data, and viva demo support |

## Sprint planning

- Sprint 1 planning: 15 Dec 2026
- Sprint 2 planning: 22 Dec 2026
- Output: [Sprint Plans](02-sprint-plans.md)

## Daily stand-ups

Stand-ups were held on working days during both sprints. Each member answered:

1. What did I finish since the last stand-up?
2. What will I do next?
3. What is blocking me?

Because the team has 10 members, each pair gave one combined update so the meeting stayed short.

### Sample Sprint 1 stand-up notes

| Date | Update | Blocker |
| --- | --- | --- |
| 16 Dec 2026 | Auth API in progress; login screen started | Need a shared user schema |
| 17 Dec 2026 | Garage APIs working; vehicle form in progress | Plate uniqueness errors need a clear message |
| 19 Dec 2026 | Booking form can load slots | Full-slot handling still being tested |
| 20 Dec 2026 | End-to-end booking demo works for the seeded customer | New accounts still need a clearer empty-garage path |

### Sample Sprint 2 stand-up notes

| Date | Update | Blocker |
| --- | --- | --- |
| 22 Dec 2026 | Model trained; metrics saved | LLM key not required for fallback demo |
| 23 Dec 2026 | AI Advisor shows packages and alerts | Explanation text needed Product Owner review |
| 24 Dec 2026 | Admin status update reaches the customer dashboard | WebSocket reconnect after refresh |
| 26 Dec 2026 | New-customer booking path tested | Empty vehicle dropdown needed a garage prompt |
| 28 Dec 2026 | Sprint 2 review complete | Insert names and rehearse viva |

## Sprint reviews

### Sprint 1 review — 21 Dec 2026

Demonstrated:

- register and sign in
- add and edit a vehicle
- book an open time slot
- view the appointment on the dashboard

Product Owner accepted US-01 to US-07.

### Sprint 2 review — 28 Dec 2026

Demonstrated:

- AI recommendation for Aqua and Civic
- predictive alerts
- nearby-center booking
- reminder notification
- admin status change and live customer update
- admin customer directory

Product Owner accepted US-08 to US-13 and US-15.

## Sprint retrospectives

- [Sprint 1 Retrospective](04-sprint-1-retrospective.md)
- [Sprint 2 Retrospective](05-sprint-2-retrospective.md)
