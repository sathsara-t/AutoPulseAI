# Product Backlog

**Product:** AutoPulse AI — Smart Car Service Booking System  
**Team:** AutoPulse  
**Team size:** 10 members  
**Project start:** 15 December 2026  
**Sprint length:** 1 week  
**Assignment:** UCSC Agile Assignment V0.2.2

## Product goal

Build an AI-enhanced car service booking system that lets customers register, save vehicle details, receive personalized service recommendations, book a workshop slot, and follow the job until pickup.

## Priority scale

- **Must:** required by the assignment
- **Should:** needed for a complete working demo
- **Could:** optional or bonus work

## User stories

| ID | Priority | User story | Acceptance criteria | Sprint |
| --- | --- | --- | --- | --- |
| US-01 | Must | As a customer, I want to create an account so I can use the booking system. | A new user can register with name, email, and password. The account is stored in the database. Duplicate emails are rejected. | 1 |
| US-02 | Must | As a customer, I want to sign in so I can access my garage and bookings. | Valid credentials return a session token. Invalid credentials show an error. | 1 |
| US-03 | Must | As a user, I want to add details about my car so I can get personalized recommendations. | A signed-in customer can add make, model, year, plate, mileage, driving habit, last service date, and service notes. | 1 |
| US-04 | Must | As a customer, I want to edit or update my vehicle so the AI uses current mileage and history. | Mileage can be updated. Vehicle details can be edited. A vehicle with bookings cannot be deleted. | 1 |
| US-05 | Must | As a customer, I want to view service packages so I can choose the work my car needs. | The catalog lists oil, tune-up, brake, tire, major, and hybrid packages. | 1 |
| US-06 | Must | As a user, I want to book a time slot for a car service to fit my schedule. | The customer can pick a vehicle, package, center, date, and open hourly slot. A full slot is rejected. | 1 |
| US-07 | Should | As a customer, I want a dashboard so I can see my vehicles and next appointment. | After login, the customer sees vehicle count, open bookings, and the next appointment. | 1 |
| US-08 | Must | As a user, I want AI-driven suggestions for services so I can maintain my car effectively. | AI Advisor uses mileage, driving habit, and service history to return urgency, packages, and an explanation. | 2 |
| US-09 | Must | As a customer, I want reminders for upcoming services so I do not miss an appointment. | Creating a booking stores a reminder notification. | 2 |
| US-10 | Must | As a customer, I want real-time updates during the service so I know when the car is ready. | Admin status changes appear on the customer dashboard without a manual refresh. | 2 |
| US-11 | Should | As an admin, I want a dashboard to manage appointments and customer data. | Admin can view KPIs, search bookings, update status, and see the customer and vehicle directory. | 2 |
| US-12 | Could | As a customer, I want nearby service centers based on GPS so I can book the closest workshop. | The booking page can use browser location or Colombo City Center and ranks centers by distance. | 2 |
| US-13 | Could | As a customer, I want predictive maintenance alerts so I can service the car before a part is overdue. | AI Advisor shows due or overdue alerts. A mileage update can create a predictive notification. | 2 |
| US-14 | Could | As a customer, I want to book by voice so I can make an appointment hands-free. | Not implemented. Left as an optional bonus item. | — |
| US-15 | Should | As a visitor, I want a public homepage so I can understand the service before registering. | The homepage explains the product and links to sign in or create an account. | 2 |

## Definition of Done

A story is done when:

1. The feature works in the running app.
2. Data is saved in the MongoDB database where the story needs persistence.
3. The Product Owner can demonstrate the story in a sprint review.
4. Known defects that block the demo are fixed.

## Backlog notes

- Admin dashboard is optional in the assignment and was included because workshop status updates need an operator screen.
- GPS nearby centers and predictive alerts are bonus challenges and were included in Sprint 2.
- Voice booking remains optional and is not part of the current release.
