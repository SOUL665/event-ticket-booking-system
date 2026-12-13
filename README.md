# EventPass — Event Ticket Booking System

A full-stack Event Ticket Booking System built using **Test-Driven Development (TDD)**, clean layered architecture (`routes -> controllers -> services -> validators`), JWT authentication, role-based access control, and a responsive React + Tailwind CSS interface.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | Node.js, TypeScript, Express, Prisma ORM, SQLite, JWT, bcryptjs |
| **Testing** | Vitest, Supertest, `@vitest/coverage-v8` |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, React Router |

---

## Core Features & Business Rules

- **User Authentication & RBAC:** Secure registration and login with bcrypt password hashing and JWT Bearer tokens (`USER` and `ADMIN` roles).
- **Event Management (Admin Only):** Create, update, and delete events, plus add extra seat capacity (`POST /api/events/:id/add-seats`).
- **Unique Event Codes:** Enforced at both service and database levels; duplicate `eventCode` values on create or update are rejected with `409 Conflict`.
- **Upcoming Events & Multi-Field Search:** `GET /api/events` returns upcoming events chronologically; `GET /api/events/search` supports combinable filters for name, venue, category, date range, and price range.
- **Transactional Ticket Booking:** Seat availability checks, atomic seat deduction (`seatsAvailable >= tickets`), and booking creation execute inside a single Prisma transaction to prevent overselling. Rejects non-whole numbers, counts `< 1`, counts exceeding available seats, and past events.
- **Locked Booking Price:** Every booking records `totalPrice = ticketPrice * tickets` at booking time, unaffected by future event price changes.
- **Booking History & Safe Cancellation:** Users view only their own bookings (`GET /api/bookings/me`) and can cancel their own `CONFIRMED` bookings before the event starts, atomically returning tickets to `seatsAvailable`. Double cancellations and cancellations by non-owners are rejected.
- **Responsive SPA:** Tailwind CSS UI featuring search/filter controls, live price calculation in the booking modal, disabled buttons for sold-out or started events, My Bookings cancellation view, and an Admin Management dashboard.

---

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/events` | Authenticated | List all upcoming events |
| `GET` | `/api/events/search` | Authenticated | Search by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin | Create a new event |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats (`{ "seats": 50 }`) |
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets (`{ "tickets": 2 }`) |
| `GET` | `/api/bookings/me` | Authenticated | List logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Authenticated (Owner) | Cancel booking before event start and restore seats |

---

## Local Setup & Run Instructions

### Prerequisites
- Node.js (v20+)
- npm

### 1. Clone the Repository
```bash
git clone [https://github.com/SOUL665/event-ticket-booking-system.git](https://github.com/SOUL665/event-ticket-booking-system.git)
cd event-ticket-booking-system
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
npx prisma migrate dev
npm run db:seed
npm run dev
```
The API server starts at `http://localhost:4000`.

### 3. Frontend Setup (in a second terminal)
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:5173` in your browser.

### Seeded Demo Accounts
- **Regular User:** `user@example.com` / `user123`
- **Admin User:** `admin@example.com` / `admin123`

---

## Screenshots

### Login Page
![Login Page](<img width="1600" height="900" alt="SS1" src="https://github.com/user-attachments/assets/d27674c2-35c4-4512-a1ea-cce37de064b5" />
)

### Upcoming Events Dashboard & Search Filters
![Events Dashboard](<img width="1600" height="902" alt="SS2" src="https://github.com/user-attachments/assets/80c9bce5-5c42-4b99-9157-894334db3c3b" />
)

### Ticket Booking Modal
![Booking Modal](<img width="1600" height="900" alt="SS3" src="https://github.com/user-attachments/assets/801b8497-67f2-4d44-8bb1-21f13856f1c7" />
)

### My Bookings & Cancellation
![My Bookings](<img width="1600" height="900" alt="SS4" src="https://github.com/user-attachments/assets/3f87dd62-f1aa-493b-9665-7f7bcd1c8d89" />
)

### Admin Event Management
![Admin Panel](<img width="1600" height="900" alt="SS5" src="https://github.com/user-attachments/assets/a09e651e-1482-479f-9b1b-856775ba13ed" />
)

---

## Test Report

The backend was built using a Red-Green-Refactor TDD workflow against an isolated SQLite test database (`test.db`).

Run the test suite and coverage report locally:
```bash
cd backend
npm test
npm run test:coverage
```

### Test Suite Summary (6 Test Files · 36 Passing Tests)

| Test File | Tests | Scope Covered |
| :--- | :---: | :--- |
| `tests/health.test.ts` | 1 | Health check endpoint (`GET /api/health`) |
| `tests/auth.test.ts` | 6 | Registration, email normalization, duplicate email (`409`), validation (`400`), login, invalid credentials (`401`) |
| `tests/authMiddleware.test.ts` | 5 | Missing/invalid Bearer token (`401`), valid JWT attachment, non-admin block (`403`), admin access |
| `tests/events.test.ts` | 8 | Auth protection, Admin CRUD, duplicate `eventCode` on create & update (`409`), input validation, upcoming-only ordering |
| `tests/eventsSearchAndSeats.test.ts` | 6 | Case-insensitive search (`name`, `venue`, `category`), date & price range filters, admin `add-seats` validation |
| `tests/bookings.test.ts` | 10 | Transactional booking, locked `totalPrice`, invalid/excess ticket rejection, past-event guard, concurrent booking protection, user-scoped history, owner-only cancel, double-cancel prevention, post-start cancel block |

---

## My AI Usage

### AI Tools Used
- **Gemini**

### How I Used AI
- **Architecture & Database Planning:** Used Gemini to structure the layered Express + TypeScript backend (`routes`, `controllers`, `services`, `validators`, `middleware`) and design the Prisma schema with unique constraints on `User.email` and `Event.eventCode`.
- **TDD Scaffolding:** Used Gemini to draft failing Vitest + Supertest test suites prior to implementation across each feature slice (auth, middleware, events CRUD/search, add-seats, and transactional bookings/cancellations).
- **Frontend Implementation:** Used Gemini to generate React + TypeScript + Tailwind CSS components for authentication, event search/filtering, ticket booking modal, bookings history, and the admin panel.
- **Debugging & Workflow:** Used Gemini to troubleshoot Windows Git Bash multi-line paste truncation, VS Code TypeScript server caching, and PowerShell Git commands.

### Reflection on Workflow Impact
Using AI significantly accelerated boilerplate setup and helped identify edge cases early—such as preventing race conditions on seat booking with conditional updates inside Prisma transactions, preserving booking-time prices independently of later event price edits, and guarding against double cancellations. At the same time, AI output still required active verification: I ran every Red-Green-Refactor test cycle locally, caught and resolved broken file pastes and missing type definitions in VS Code, and manually tested all user and admin flows end-to-end in the browser. All AI-assisted commits carry `Co-authored-by` trailers, and the complete, unedited AI chat logs are included in the `prompts/` directory.
