# Sprint 2 Retrospective Report

**Team:** AutoPulse  
**Team size:** 10 members  
**Sprint:** Sprint 2  
**Dates:** 22 Dec 2026 – 28 Dec 2026  
**Facilitator:** Scrum Master  
**Sprint goal:** Add AI recommendations, notifications, live workshop tracking, and the admin dashboard

## Sprint outcome

Sprint 2 delivered the remaining assignment features:

- AI Advisor with urgency, packages, explanation, and predictive alerts
- booking reminders and status notifications
- live customer updates over WebSocket
- admin dashboard for appointments and customer data
- GPS / Colombo nearby-center ranking and map booking
- public homepage and real account login

The sprint goal was met. Voice booking stayed out of scope as an optional bonus.

## What went well

- Named owners from the Sprint 1 retrospective reduced waiting between the AI, frontend, and testing pairs.
- The local scikit-learn fallback kept the AI demo working without Gemini or Ollama.
- Seeded Aqua and Civic vehicles made it easy to show high-urgency and low-urgency recommendations.
- Admin status changes updating the customer dashboard gave a clear live-demo moment for the viva.
- Nearby-center ranking and the map made the booking flow more realistic.
- The Sprint 1 action to test a new customer account exposed the empty vehicle dropdown, and the Book Service page was updated with a garage prompt.

## What did not go well

- AI documentation was written late, after the feature already worked.
- Homepage changes took extra review cycles because the first layout felt empty after unused demo panels were removed.
- The live database file is SQLite binary, which confused the team until a readable SQL dump was added.
- Reminder notifications are created when a booking is made. There is no separate scheduled job that sends a reminder the day before service.
- Coordinating 10 members for the viva still needs a shorter speaking order.

## What we learned

- A hybrid design is safer for a student demo: ML first, optional LLM second, local fallback always available.
- Bonus features such as GPS are useful only if the main booking path still works when location permission is denied.
- Assignment marks depend on both the running system and the Scrum documents.
- New-user testing finds issues that seeded demo accounts hide.
- A 10-member team can finish two one-week sprints if each story has one owner and one tester.

## Action items after Sprint 2

| Action | Owner | Due |
| --- | --- | --- |
| Insert real team member names into the assignment documents | Scrum Master | Before submission |
| Rehearse the 15-minute viva with the demo script | Whole team | Before viva |
| Keep `AI_PROVIDER=fallback` ready if the venue has no LLM access | Developer 5 | Viva day |
| Prepare answers for how recommendations are generated | Developer 5, Developer 6, Product Owner | Before viva |
| Optional later improvement: voice booking | Developer 4 | After assessment, if time allows |

## Team feedback

- Write documentation during the sprint, not only at the end.
- Keep one stable demo script and freeze seed data before the review.
- Continue daily stand-ups through viva preparation.
- For the viva, use a small speaking group and keep the other members ready for questions.

## Retrospective decision

The product is ready for demonstration. Remaining work is submission packaging: named team roles, printed or exported documents, and viva rehearsal. Voice booking remains an optional future improvement.
