# 🎟️ Showtime: Event Ticket Booking System

A full-stack **MERN + TypeScript** application for browsing events, booking tickets and managing events as an admin. It was built test-first for the Incubyte TDD kata.

- **Backend:** Node.js, Express 5, TypeScript, MongoDB (Mongoose), JWT auth, bcrypt, zod validation
- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, React Router
- **Tests:** Jest, Supertest and mongodb-memory-server (API); Vitest and Testing Library (UI)

![Events dashboard](docs/screenshots/02-events-dashboard.png)

---

## Contents

1. [Features](#features)
2. [Architecture](#architecture)
3. [API reference](#api-reference)
4. [Business rules and how they are enforced](#business-rules-and-how-they-are-enforced)
5. [Running locally](#running-locally)
6. [Testing and test report](#testing-and-test-report)
7. [Screenshots](#screenshots)
8. [TDD and commit history](#tdd-and-commit-history)
9. [My AI Usage](#my-ai-usage)
10. [Possible follow-ups](#possible-follow-ups)

---

## Features

**Users**
- Register and log in (JWT stored client-side, sent as a `Bearer` token)
- Dashboard of upcoming events with category art, date badges and a "seats left" hint
- Search and filter by name, venue, category, date range and price range
- Pick 1–10 tickets and **Book**. The button is disabled when the event is sold out or has already started
- **My bookings** with the price paid, status, totals, and a **Cancel** button only on bookings that can still be cancelled

**Admins**
- Create, edit (changed fields only) and delete events
- Add seats to any event
- See past events alongside upcoming ones

**UX**
- Responsive from 360 px phones up (mobile menu, collapsible filters, bottom-sheet dialogs)
- Toast notifications, confirm dialogs for destructive actions, inline field errors straight from the API

## Architecture

```
event-ticket-booking/
├── server/                    Express API (TypeScript)
│   ├── src/
│   │   ├── config/            env parsing (zod) and the Mongo connection
│   │   ├── models/            Mongoose schemas: User, Event, Booking
│   │   ├── repositories/      data access, including atomic seat updates
│   │   ├── services/          business rules (auth, events, bookings, seeding)
│   │   ├── controllers/       HTTP <-> service translation
│   │   ├── routes/            routers, auth and validation middleware wiring
│   │   ├── middleware/        authenticate, requireRole, validate, error handler
│   │   ├── validators/        zod request schemas
│   │   ├── utils/             typed errors, JWT, bcrypt, helpers
│   │   ├── scripts/seed.ts    `npm run seed`
│   │   ├── container.ts       composition root (dependency injection)
│   │   ├── app.ts             app factory (no side effects, used by tests)
│   │   └── server.ts          process entry point
│   └── tests/
│       ├── unit/              services and middleware with stubbed dependencies
│       ├── integration/       HTTP-level specs against an in-memory MongoDB
│       └── helpers/           test DB lifecycle and factories
├── client/                    React SPA
│   └── src/
│       ├── api/               fetch client + typed endpoint modules
│       ├── components/        UI building blocks (BookingControl, EventCard, …)
│       ├── pages/             Events, My bookings, Admin, Login, Register
│       ├── context/           AuthContext, ToastContext
│       ├── hooks/             useAsyncData
│       └── lib/               booking rules, formatting, categories
├── docs/                      test report and screenshots
├── prompts/                   AI chat history (see prompts/README.md)
├── scripts/                   generate-test-report.sh
└── docker-compose.yml         local MongoDB
```

Requests flow **route → middleware (auth, zod validation) → controller → service → repository → Mongoose model**. Services depend only on repositories, which are wired together in `container.ts`, so unit tests can swap them for stubs. Every error leaves the API in one envelope:

```json
{ "error": { "code": "INSUFFICIENT_SEATS", "message": "Only 3 seats are available" } }
```

Validation errors add `details: [{ field, message }]`, which the UI shows next to the matching input.

## API reference

All routes except auth require `Authorization: Bearer <token>`.

| Method | Path | Who | Description |
|---|---|---|---|
| POST | `/api/auth/register` | public | `{ name, email, password }` → `201 { token, user }` |
| POST | `/api/auth/login` | public | `{ email, password }` → `{ token, user }` |
| GET | `/api/events` | user | Upcoming events, soonest first (`?includePast=true` for admins) |
| GET | `/api/events/search` | user | `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| GET | `/api/events/:id` | user | A single event |
| POST | `/api/events` | admin | Create an event |
| PUT | `/api/events/:id` | admin | Update details (seats are changed only via add-seats) |
| DELETE | `/api/events/:id` | admin | Delete an event and cancel its confirmed bookings |
| POST | `/api/events/:id/book` | user | `{ "tickets": 2 }` → `201 { booking }` |
| POST | `/api/events/:id/add-seats` | admin | `{ "seats": 50 }` |
| GET | `/api/bookings/me` | user | The current user's bookings, newest first |
| POST | `/api/bookings/:id/cancel` | owner | Cancel a booking |
| GET | `/api/health` | public | Liveness check |

An event has: `id`, `code` (unique), `name`, `description`, `venue`, `category` (`concert`, `conference`, `sports`, `theatre`, `comedy`, `festival`, `workshop`, `other`), `dateTime`, `price`, `seatsAvailable`.

## Business rules and how they are enforced

| Rule | Enforcement | Error code |
|---|---|---|
| Unique event code on create **and** update | Codes are stored upper-case (case-insensitive). The service pre-checks, and a unique index catches races (E11000 is mapped to the same error) | `409 DUPLICATE_EVENT_CODE` |
| Tickets are a whole number ≥ 1 | zod `int().min(1)`; strings such as `"2"` are rejected | `400 VALIDATION_ERROR` |
| Tickets ≤ seats available, and seats never change on a rejected booking | One atomic `findOneAndUpdate({ seatsAvailable: { $gte: n }, dateTime: { $gt: now } }, { $inc: { seatsAvailable: -n } })`. Twelve concurrent requests for 5 seats produce exactly 5 bookings (tested) | `409 INSUFFICIENT_SEATS` / `SOLD_OUT` |
| No booking of past or started events | Same conditional update; the failure is then explained precisely | `409 EVENT_ALREADY_STARTED` |
| Booking record | Stores user, event, tickets, `unitPrice` snapshot, `totalPrice = unitPrice × tickets`, `bookedAt`, `status`, plus an event snapshot so the booking stays readable after edits or deletion | |
| Only the owner can cancel | Ownership check (admins included) | `403 NOT_BOOKING_OWNER` |
| Cancel only before the event starts | Checked against the live event date | `409 EVENT_ALREADY_STARTED` |
| No double cancellation, seats restored once | Atomic `confirmed → cancelled` flip **before** `$inc` returns the seats, so concurrent cancels restore seats once (tested) | `409 BOOKING_ALREADY_CANCELLED` |

## Running locally

**Prerequisites:** Node.js 20+ and Docker (for MongoDB), or any MongoDB 6+ you already run.

### 1. Start MongoDB

```bash
docker compose up -d mongo        # mongodb://127.0.0.1:27017
```

### 2. Backend

```bash
cd server
cp .env.example .env              # adjust MONGODB_URI / JWT_SECRET if needed
npm install
npm run seed                      # admin + demo user + 10 sample events (safe to re-run)
npm run dev                       # http://localhost:4000
```

Other scripts: `npm test`, `npm run test:coverage`, `npm run typecheck`, `npm run build && npm start`.

| Seeded account | Email | Password |
|---|---|---|
| Admin | `admin@example.com` | `Admin@12345` |
| Demo user | `user@example.com` | `User@12345` |

These come from `SEED_*` variables in `server/.env`. Public sign-ups always get the `user` role; admins are created only by the seed script.

### 3. Frontend

```bash
cd client
npm install
npm run dev                       # http://localhost:5173 (proxies /api to :4000)
```

To point the UI at an API on another host, set `VITE_API_URL` (see `client/.env.example`). Other scripts: `npm test`, `npm run test:coverage`, `npm run build`.

## Testing and test report

| Suite | Tests | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|
| Backend (Jest) | **110 passed** | 98.62% | 87.62% | 99.05% | 98.76% |
| Frontend (Vitest) | **42 passed** | 81.99% | 80.91% | 71.91% | 84.43% |

📄 **Full report with every test name and the coverage tables: [docs/test-report.md](docs/test-report.md)**. Regenerate it with `./scripts/generate-test-report.sh`.

The backend runs integration tests against a throwaway **mongodb-memory-server** (tests only; the app itself always uses a real MongoDB), plus unit tests for services and middleware with stubbed repositories. The suite covers every business rule above, including concurrent booking and concurrent cancellation. Frontend tests cover the booking rules, the Book button's disabled states, Cancel visibility, the API client, protected routes, and the login, register, events, bookings and admin pages.

## Screenshots

| | |
|---|---|
| **Login**<br>![Login](docs/screenshots/01-login.png) | **Registration with validation errors**<br>![Register](docs/screenshots/03-register-validation.png) |
| **Search: Mumbai venues up to ₹1,000**<br>![Search](docs/screenshots/04-search-filters.png) | **Booking 2 tickets (seats update in place)**<br>![Booking](docs/screenshots/05-booking-success.png) |
| **My bookings**<br>![My bookings](docs/screenshots/06-my-bookings.png) | **Cancel confirmation**<br>![Cancel](docs/screenshots/07-cancel-confirmation.png) |
| **After cancelling: no Cancel button on cancelled bookings**<br>![Cancelled](docs/screenshots/08-booking-cancelled.png) | **Admin console**<br>![Admin](docs/screenshots/09-admin-console.png) |
| **Admin: create event**<br>![Create](docs/screenshots/10-admin-create-event.png) | **Admin: duplicate code rejected**<br>![Duplicate](docs/screenshots/11-admin-duplicate-code.png) |
| **Admin: add seats to a sold-out event**<br>![Add seats](docs/screenshots/12-admin-add-seats.png) | **Admin: edit event**<br>![Edit](docs/screenshots/13-admin-edit-event.png) |
| **Admin: delete confirmation**<br>![Delete](docs/screenshots/14-admin-delete-confirmation.png) | **Full events dashboard (sold-out card disabled)**<br>![Dashboard](docs/screenshots/02-events-dashboard.png) |

**Mobile**

| Events | Menu | My bookings |
|---|---|---|
| ![Mobile events](docs/screenshots/15-mobile-events.png) | ![Mobile menu](docs/screenshots/16-mobile-menu.png) | ![Mobile bookings](docs/screenshots/17-mobile-bookings.png) |

All screenshots were taken from the app running locally against a real MongoDB (Docker), seeded with `npm run seed`.

## TDD and commit history

The backend was built in explicit **red → green → refactor** steps, and each step is its own commit on `main`:

- `test(...)`: failing specs that describe the next behaviour (red)
- `feat(...)`: the smallest implementation that makes them pass (green)
- `refactor(...)`: clean-up with the suite still green

For example: `test(bookings): add failing specs for booking, my bookings and cancellation rules` → `feat(bookings): implement atomic booking, my bookings and owner-only cancellation`, or `test(events): add failing specs for duplicate-code races caught by the unique index` → `refactor(events): let the unique index be the final word on duplicate event codes`. The frontend follows the same pattern for its key components. Run `git log --oneline --reverse` to read the story.

## My AI Usage

### Tools used

- **Capy** (capy.ai), an AI software-engineering agent platform, running **Claude** (Anthropic) models.

### How AI was used

This project was produced by AI agents directed by me (Ayush Patel). I gave the kata specification and high-level direction (MERN stack, clean folder structure, "do everything the kata asks"). The Capy agents then:

- created the repository and planned the architecture (layered Express API, React SPA folder structure)
- wrote the tests first and then the implementation for every backend feature, committing each red/green/refactor step separately
- wrote the frontend components, pages and their Vitest tests
- ran the app locally against MongoDB, clicked through every flow in a browser, fixed a layout bug found that way, and captured the screenshots
- generated the test report and wrote this README

Every commit carries a `Co-authored-by: Capy (Claude) <AI@users.noreply.github.com>` trailer and a body that says what the AI did. The full, unedited chat history goes in [`prompts/`](prompts/README.md).

### Reflection

> **TODO (Ayush):** write your own reflection here: how AI changed your workflow, what you reviewed or changed yourself, where it helped, where it needed correcting, and what you would do differently. This section is deliberately left for you, so that it reflects your views rather than the AI's.

## Possible follow-ups

- **Deployment (optional, not done):** e.g. the API on Render/Railway with MongoDB Atlas, and the client on Vercel/Netlify with `VITE_API_URL` pointing at the API.
- Pagination for large event lists, and event images.
- Refresh tokens and rate limiting on auth endpoints.
- MongoDB transactions (replica set) as an extra safety net around booking creation. Today a failed booking insert is compensated by returning the seats.
