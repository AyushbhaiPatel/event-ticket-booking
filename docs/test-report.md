# Test Report

Generated on 2026-12-13 15:32 UTC by `scripts/generate-test-report.sh`.

| Suite | Result | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|
| Server | 110 passed, 110 total | 98.62% | 87.62% | 99.05% | 98.76% |
| Client | 42 passed (42) | 81.99% | 80.91% | 71.91% | 84.43% |

## Backend (Jest + Supertest + mongodb-memory-server)

```text
PASS tests/unit/booking.service.test.ts
  BookingService.book
    ✓ puts the reserved seats back if saving the booking fails (5 ms)
    ✓ snapshots the price at booking time (1 ms)
    ✓ uses singular wording when exactly one seat is left (1 ms)
  BookingService.cancel
    ✓ reports EVENT_NOT_FOUND when the event no longer exists
    ✓ treats losing the atomic cancel race as already cancelled and restores no seats

PASS tests/integration/error-handling.test.ts
  error handling
    ✓ answers malformed JSON with a 400 INVALID_JSON (28 ms)
    ✓ hides unexpected errors behind a generic 500 (4 ms)

PASS tests/integration/events-search.test.ts
  GET /api/events/search
    ✓ returns all upcoming events when no filters are given (47 ms)
    ✓ matches name case-insensitively and partially (17 ms)
    ✓ treats regex characters in the search text literally (14 ms)
    ✓ filters by venue (11 ms)
    ✓ filters by category (15 ms)
    ✓ filters by date range (inclusive) (17 ms)
    ✓ filters by price range (inclusive, free events included) (14 ms)
    ✓ combines filters (15 ms)
    ✓ never returns events that already started, even with an earlier "from" (12 ms)
    ✓ rejects unknown category with a validation error (14 ms)
    ✓ rejects non-numeric price with a validation error (11 ms)
    ✓ rejects negative price with a validation error (7 ms)
    ✓ rejects inverted price range with a validation error (8 ms)
    ✓ rejects invalid date with a validation error (20 ms)
    ✓ rejects inverted date range with a validation error (13 ms)

PASS tests/integration/auth.test.ts
  POST /api/auth/register
    ✓ creates a user with the default "user" role and returns a JWT (25 ms)
    ✓ never returns the password hash (8 ms)
    ✓ ignores attempts to self-assign the admin role (9 ms)
    ✓ rejects a duplicate email regardless of case (9 ms)
    ✓ rejects missing name with a field-level validation error (3 ms)
    ✓ rejects invalid email with a field-level validation error (3 ms)
    ✓ rejects short password with a field-level validation error (3 ms)
  POST /api/auth/login
    ✓ returns a token and the user for valid credentials (11 ms)
    ✓ rejects a wrong password without revealing which field was wrong (11 ms)
    ✓ rejects an unknown email with the same error (12 ms)
    ✓ requires both email and password (9 ms)

PASS tests/integration/bookings.test.ts
  POST /api/events/:id/book
    ✓ requires authentication (46 ms)
    ✓ books tickets, stores the booking record and decreases seats (80 ms)
    ✓ allows booking every remaining seat (25 ms)
    ✓ rejects a zero ticket count and leaves seats unchanged (17 ms)
    ✓ rejects a negative ticket count and leaves seats unchanged (22 ms)
    ✓ rejects a fractional ticket count and leaves seats unchanged (17 ms)
    ✓ rejects a a numeric string ticket count and leaves seats unchanged (16 ms)
    ✓ rejects a missing ticket count and leaves seats unchanged (15 ms)
    ✓ rejects requests for more tickets than seats available (22 ms)
    ✓ reports a sold out event clearly (15 ms)
    ✓ rejects booking an event that has already started (14 ms)
    ✓ returns 404 for an unknown event (16 ms)
    ✓ never oversells under concurrent bookings (104 ms)
  GET /api/bookings/me
    ✓ lists only the current user's bookings, newest first (41 ms)
    ✓ keeps the price paid even if the event price changes later (36 ms)
    ✓ still shows bookings whose event was deleted (53 ms)
    ✓ requires authentication (10 ms)
  POST /api/bookings/:id/cancel
    ✓ cancels the booking and returns its tickets to the event (25 ms)
    ✓ only lets the user who made the booking cancel it (27 ms)
    ✓ cannot cancel the same booking twice (28 ms)
    ✓ restores seats only once when two cancellations race (29 ms)
    ✓ cannot cancel once the event has started (20 ms)
    ✓ returns 404 for an unknown booking and 400 for a malformed id (14 ms)
  deleting an event with bookings
    ✓ cancels its confirmed bookings so nobody holds tickets to a deleted event (17 ms)

PASS tests/integration/events.test.ts
  authentication on event routes
    ✓ get /api/events requires a token (56 ms)
    ✓ get /api/events/search requires a token (13 ms)
    ✓ post /api/events requires a token (15 ms)
  POST /api/events
    ✓ lets an admin create an event and returns it (47 ms)
    ✓ forbids regular users from creating events (11 ms)
    ✓ rejects a duplicate event code (case-insensitive) with a clear error (23 ms)
    ✓ rejects missing name (12 ms)
    ✓ rejects unknown category (9 ms)
    ✓ rejects negative price (10 ms)
    ✓ rejects fractional seats (9 ms)
    ✓ rejects negative seats (13 ms)
    ✓ rejects invalid date (10 ms)
    ✓ rejects date in the past (7 ms)
  GET /api/events
    ✓ lists only upcoming events, soonest first (23 ms)
    ✓ lets admins include past events for management screens (18 ms)
    ✓ ignores includePast for regular users (12 ms)
  GET /api/events/:id
    ✓ returns a single event (29 ms)
    ✓ returns 404 for an unknown id (11 ms)
    ✓ returns 400 for a malformed id (8 ms)
  PUT /api/events/:id
    ✓ lets an admin update details partially (23 ms)
    ✓ allows keeping the event its own code (12 ms)
    ✓ rejects changing the code to one used by another event (21 ms)
    ✓ rejects an empty update (14 ms)
    ✓ does not allow seats to be overwritten (use add-seats instead) (14 ms)
    ✓ forbids regular users (13 ms)
    ✓ returns 404 for an unknown event (10 ms)
  DELETE /api/events/:id
    ✓ lets an admin delete an event (18 ms)
    ✓ forbids regular users (16 ms)
    ✓ returns 404 for an unknown event (11 ms)
  POST /api/events/:id/add-seats
    ✓ lets an admin add seats to an event (16 ms)
    ✓ rejects an invalid seat count (0) without changing seats (14 ms)
    ✓ rejects an invalid seat count (-5) without changing seats (14 ms)
    ✓ rejects an invalid seat count (2.5) without changing seats (12 ms)
    ✓ rejects an invalid seat count ("10") without changing seats (14 ms)
    ✓ rejects an invalid seat count (null) without changing seats (13 ms)
    ✓ forbids regular users (13 ms)
    ✓ returns 404 for an unknown event (11 ms)

PASS tests/unit/auth.middleware.test.ts
  authenticate middleware
    ✓ rejects requests without a bearer token (1 ms)
    ✓ rejects a non-bearer authorization scheme
    ✓ rejects a tampered token (1 ms)
    ✓ rejects an expired token with a dedicated code
    ✓ attaches the authenticated user to the request for a valid token (3 ms)
  requireRole middleware
    ✓ lets users with the required role through
    ✓ blocks users without the required role with a 403
    ✓ treats a missing authentication context as 401

PASS tests/integration/health.test.ts
  GET /api/health
    ✓ reports that the API is up (4 ms)
    ✓ returns a JSON 404 for unknown routes (3 ms)

PASS tests/unit/event.service.test.ts
  EventService unique code race conditions
    ✓ reports DUPLICATE_EVENT_CODE when the unique index rejects a create (1 ms)
    ✓ reports DUPLICATE_EVENT_CODE when the unique index rejects an update
    ✓ does not swallow unrelated database errors
  EventService upcoming filter
    ✓ uses the injected clock to decide what is upcoming

PASS tests/integration/seed.test.ts
  seedDatabase
    ✓ creates an admin, a demo user and upcoming sample events (42 ms)
    ✓ is idempotent: running it twice does not duplicate anything (39 ms)

------------------------|---------|----------|---------|---------|-------------------
File                    | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
------------------------|---------|----------|---------|---------|-------------------
All files               |   98.62 |    87.62 |   99.05 |   98.76 |                   
 src                    |   97.29 |        0 |     100 |   97.22 |                   
  app.ts                |      95 |        0 |     100 |   94.73 | 18                
  container.ts          |     100 |      100 |     100 |     100 |                   
 src/config             |   72.72 |        0 |      50 |      80 |                   
  env.ts                |   72.72 |        0 |      50 |      80 | 24-25             
 src/controllers        |     100 |      100 |     100 |     100 |                   
  auth.controller.ts    |     100 |      100 |     100 |     100 |                   
  booking.controller.ts |     100 |      100 |     100 |     100 |                   
  event.controller.ts   |     100 |      100 |     100 |     100 |                   
 src/middleware         |   97.91 |    81.25 |     100 |   97.72 |                   
  auth.ts               |     100 |      100 |     100 |     100 |                   
  error-handler.ts      |   93.33 |       80 |     100 |    92.3 | 28                
  validate.ts           |     100 |       75 |     100 |     100 | 13,19             
 src/models             |     100 |      100 |     100 |     100 |                   
  booking.model.ts      |     100 |      100 |     100 |     100 |                   
  event.model.ts        |     100 |      100 |     100 |     100 |                   
  user.model.ts         |     100 |      100 |     100 |     100 |                   
 src/repositories       |     100 |      100 |     100 |     100 |                   
  booking.repository.ts |     100 |      100 |     100 |     100 |                   
  event.repository.ts   |     100 |      100 |     100 |     100 |                   
  user.repository.ts    |     100 |      100 |     100 |     100 |                   
 src/routes             |     100 |      100 |     100 |     100 |                   
  auth.routes.ts        |     100 |      100 |     100 |     100 |                   
  booking.routes.ts     |     100 |      100 |     100 |     100 |                   
  event.routes.ts       |     100 |      100 |     100 |     100 |                   
  index.ts              |     100 |      100 |     100 |     100 |                   
 src/services           |     100 |    96.36 |     100 |     100 |                   
  auth.service.ts       |     100 |      100 |     100 |     100 |                   
  booking.service.ts    |     100 |      100 |     100 |     100 |                   
  event.service.ts      |     100 |    97.05 |     100 |     100 | 29                
  seed.service.ts       |     100 |       50 |     100 |     100 | 55                
 src/utils              |    97.5 |    61.53 |     100 |    97.5 |                   
  errors.ts             |     100 |       50 |     100 |     100 | 30,42             
  mongo-errors.ts       |     100 |      100 |     100 |     100 |                   
  password.ts           |     100 |       50 |     100 |     100 | 3                 
  regex.ts              |     100 |      100 |     100 |     100 |                   
  token.ts              |   92.85 |       50 |     100 |   92.85 | 23                
 src/validators         |     100 |      100 |     100 |     100 |                   
  auth.validators.ts    |     100 |      100 |     100 |     100 |                   
  booking.validators.ts |     100 |      100 |     100 |     100 |                   
  common.validators.ts  |     100 |      100 |     100 |     100 |                   
  event.validators.ts   |     100 |      100 |     100 |     100 |                   
------------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 98.62% ( 430/436 )
Branches     : 87.62% ( 85/97 )
Functions    : 99.05% ( 105/106 )
Lines        : 98.76% ( 400/405 )
================================================================================
Test Suites: 10 passed, 10 total
Tests:       110 passed, 110 total
Snapshots:   0 total
Time:        3.371 s, estimated 5 s
Ran all test suites.
```

## Frontend (Vitest + Testing Library)

```text

 RUN  v5.1.2 /home/user/.capy/work/event-ticket-booking/client
      Coverage enabled with v8

 ✓ src/pages/LoginPage.test.tsx > LoginPage > logs the user in and takes them to the events page 266ms
 ✓ src/pages/LoginPage.test.tsx > LoginPage > shows the server error when credentials are wrong 88ms
 ✓ src/pages/RegisterPage.test.tsx > RegisterPage > registers and lands on the events page 300ms
 ✓ src/components/EventForm.test.tsx > EventForm > collects every field needed to create an event 352ms
 ✓ src/components/EventForm.test.tsx > EventForm > only sends changed fields when editing and never edits seats directly 85ms
 ✓ src/pages/RegisterPage.test.tsx > RegisterPage > shows field-level errors from the server 174ms
 ✓ src/components/EventForm.test.tsx > EventForm > shows field errors returned by the server 41ms
 ✓ src/pages/AdminEventsPage.test.tsx > AdminEventsPage > loads every event, including past ones 52ms
 ✓ src/components/BookingControl.test.tsx > BookingControl > books the chosen number of tickets 122ms
 ✓ src/components/BookingControl.test.tsx > BookingControl > only offers as many tickets as there are seats 7ms
 ✓ src/components/BookingControl.test.tsx > BookingControl > disables the Book button when the event is sold out 3ms
 ✓ src/components/BookingControl.test.tsx > BookingControl > disables the Book button when the event has already started 2ms
 ✓ src/components/BookingControl.test.tsx > BookingControl > disables the button and shows progress while the booking is in flight 26ms
 ✓ src/pages/AdminEventsPage.test.tsx > AdminEventsPage > adds seats to an event 159ms
 ✓ src/pages/AdminEventsPage.test.tsx > AdminEventsPage > rejects a fractional seat count before calling the API 67ms
 ✓ src/pages/AdminEventsPage.test.tsx > AdminEventsPage > deletes an event after confirmation 40ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > shows upcoming events and books tickets, updating seats left 170ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > searches with the chosen filters 113ms
 ✓ src/components/BookingCard.test.tsx > BookingCard > shows booking details including the price paid 36ms
 ✓ src/components/ProtectedRoute.test.tsx > ProtectedRoute > redirects anonymous visitors to the login page 40ms
 ✓ src/components/ProtectedRoute.test.tsx > ProtectedRoute > renders the page for a logged-in user 3ms
 ✓ src/components/ProtectedRoute.test.tsx > ProtectedRoute > keeps regular users out of admin-only pages 5ms
 ✓ src/components/ProtectedRoute.test.tsx > ProtectedRoute > lets admins into admin-only pages 3ms
 ✓ src/components/BookingCard.test.tsx > BookingCard > offers Cancel for a confirmed booking of a future event 82ms
 ✓ src/components/BookingCard.test.tsx > BookingCard > hides Cancel for a cancelled booking 4ms
 ✓ src/components/BookingCard.test.tsx > BookingCard > hides Cancel once the event has started 3ms
 ✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > lists bookings and cancels one after confirmation 152ms
 ✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > shows an empty state when there are no bookings 10ms
 ✓ src/api/client.test.ts > apiRequest > sends JSON and the bearer token, and returns the parsed body 6ms
 ✓ src/api/client.test.ts > apiRequest > returns undefined for 204 responses 1ms
 ✓ src/api/client.test.ts > apiRequest > throws an ApiError carrying the server error code and message 1ms
 ✓ src/api/client.test.ts > apiRequest > turns network failures into a friendly ApiError 1ms
 ✓ src/api/events.test.ts > toQuery > drops empty filters 2ms
 ✓ src/api/events.test.ts > toQuery > encodes text and price filters 0ms
 ✓ src/api/events.test.ts > toQuery > expands date-only ranges to cover whole local days 0ms
 ✓ src/lib/eventRules.test.ts > getBookingAvailability > is bookable when the event is in the future and has seats 2ms
 ✓ src/lib/eventRules.test.ts > getBookingAvailability > is not bookable when sold out 0ms
 ✓ src/lib/eventRules.test.ts > getBookingAvailability > is not bookable once the event has started, even with seats left 0ms
 ✓ src/lib/eventRules.test.ts > getBookingAvailability > caps the ticket picker so huge venues stay usable 0ms
 ✓ src/lib/eventRules.test.ts > canCancelBooking > allows cancelling a confirmed booking before the event starts 0ms
 ✓ src/lib/eventRules.test.ts > canCancelBooking > does not allow cancelling an already cancelled booking 0ms
 ✓ src/lib/eventRules.test.ts > canCancelBooking > does not allow cancelling once the event has started 0ms

 Test Files  12 passed (12)
      Tests  42 passed (42)
   Start at  15:32:19
   Duration  3.70s (environment 52%, tests 27%, import 9%, setup 8%, worker 4%, transform 1%)

Environment  jsdom was created 12 times · 4.76s total, 52% of tracked time
             create it once per worker with pool: 'vmThreads' (keeps per-file isolation) or isolate: false (shares it across files)
             learn more: https://vitest.dev/guide/improving-performance#test-environments

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   81.99 |    80.91 |   71.91 |   84.43 |                   
 src               |       0 |        0 |       0 |       0 |                   
  App.tsx          |       0 |        0 |       0 |       0 | 16-21             
 src/api           |    62.9 |    79.48 |   23.07 |      70 |                   
  auth.ts          |   33.33 |      100 |       0 |   33.33 | 6-8               
  bookings.ts      |       0 |      100 |       0 |       0 | 4-7               
  client.ts        |   92.85 |    81.81 |      80 |     100 | 59-63             
  events.ts        |      44 |    76.47 |   13.33 |      50 | 24-40             
  types.ts         |     100 |      100 |     100 |     100 |                   
 src/components    |   81.34 |    81.31 |      76 |   80.99 |                   
  AddSeatsForm.tsx |   88.88 |      100 |     100 |   88.88 | 27-28             
  AppLayout.tsx    |       0 |      100 |       0 |       0 | 5                 
  AuthLayout.tsx   |     100 |      100 |     100 |     100 |                   
  BookingCard.tsx  |     100 |      100 |     100 |     100 |                   
  ...ngControl.tsx |     100 |      100 |     100 |     100 |                   
  ...goryBadge.tsx |     100 |      100 |     100 |     100 |                   
  ...irmDialog.tsx |     100 |      100 |     100 |     100 |                   
  EventCard.tsx    |   88.88 |    66.66 |     100 |   85.71 | 12                
  EventFilters.tsx |   76.47 |       50 |   66.66 |   78.57 | 22-23,53          
  EventForm.tsx    |   94.28 |    93.75 |     100 |   93.33 | 77-78             
  Logo.tsx         |     100 |      100 |     100 |     100 |                   
  Navbar.tsx       |       0 |        0 |       0 |       0 | 6-54              
  PageHeader.tsx   |     100 |       50 |     100 |     100 | 8                 
  ...ctedRoute.tsx |     100 |      100 |     100 |     100 |                   
 src/components/ui |     100 |     93.1 |     100 |     100 |                   
  Alert.tsx        |     100 |      100 |     100 |     100 |                   
  Button.tsx       |     100 |      100 |     100 |     100 |                   
  EmptyState.tsx   |     100 |      100 |     100 |     100 |                   
  Field.tsx        |     100 |      100 |     100 |     100 |                   
  Modal.tsx        |     100 |    77.77 |     100 |     100 | 15,34             
  Spinner.tsx      |     100 |      100 |     100 |     100 |                   
 src/context       |   81.48 |    68.42 |      70 |   93.18 |                   
  AuthContext.tsx  |    87.5 |       75 |   88.88 |    93.1 | 23,38             
  ToastContext.tsx |   72.72 |    57.14 |   54.54 |   93.33 | 45                
 src/hooks         |   89.47 |    33.33 |     100 |   93.75 |                   
  useAsyncData.ts  |   89.47 |    33.33 |     100 |   93.75 | 22                
 src/lib           |      96 |       90 |     100 |      95 |                   
  categories.ts    |     100 |      100 |     100 |     100 |                   
  errors.ts        |   85.71 |       75 |     100 |      75 | 5                 
  eventRules.ts    |     100 |      100 |     100 |     100 |                   
  format.ts        |     100 |      100 |     100 |     100 |                   
 src/pages         |   85.82 |    83.92 |   81.13 |   86.48 |                   
  ...ventsPage.tsx |      74 |       75 |   69.23 |   72.97 | ...1-43,58,68,119 
  EventsPage.tsx   |   88.23 |       90 |     100 |   86.66 | 31-32             
  LoginPage.tsx    |     100 |      100 |     100 |     100 |                   
  ...kingsPage.tsx |    87.5 |    81.25 |    90.9 |   88.88 | 31,89             
  NotFoundPage.tsx |       0 |      100 |       0 |       0 | 4                 
  RegisterPage.tsx |     100 |      100 |     100 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 81.99% ( 378/461 )
Branches     : 80.91% ( 212/262 )
Functions    : 71.91% ( 128/178 )
Lines        : 84.43% ( 331/392 )
================================================================================
```
