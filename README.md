# UK EV Energy Dashboard

Web application for EV drivers to inspect the UK energy mix, find the cleanest charging window, and book chargers.

## Stack
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Recharts, Leaflet
- **Backend:** Node.js, Express, TypeScript, Prisma ORM, Zod, JWT
- **Database:** PostgreSQL (Neon / Docker for local development)

## Running locally

1. Install dependencies from the repository root:
```bash
npm install
```

2. Configure `backend/.env`:
```env
DATABASE_URL="postgresql://..."
JWT_SECRET="your-secret-key"
```

3. Initialize the database schema and seed initial chargers:
```bash
cd backend
npx prisma contract emit
npx prisma db init
npm run seed
```

4. Start backend and frontend in two separate terminals:
```bash
cd backend && npm run dev    # http://localhost:3001
cd frontend && npm run dev   # http://localhost:5173
```

## Running tests

From the repository root:
```bash
npm test
```

Or per workspace:
```bash
cd backend && npm test
cd frontend && npm test
```

## Testing strategy & justification

### Backend (`backend/src/test/`)
- **Energy mix & sliding window (`energyData.service.test.ts`):** The core domain algorithm aggregates 30-minute intervals across 3 days and finds the cleanest consecutive window (`hours * 2` intervals). Off-by-one or grouping bugs here silently produce wrong charging recommendations, so verifying it with deterministic mocked API responses is critical.
- **Reservation validation & conflict detection (`reservation.service.test.ts`):** Enforces all business invariants — rejecting past start times, durations outside 1–6 full hours, overlapping bookings on the same charger (`409`), and missing/unauthorized cancellations (`404`).
- **Authentication & middleware (`auth.service.test.ts`, `authMiddleware.test.ts`):** Ensures passwords are never exposed in responses, duplicate emails are rejected, and protected endpoints block missing or invalid JWT tokens (`401`).

### Frontend (`frontend/src/test/`)
- **Auth flow (`AuthForm.test.tsx`):** Verifies login/register mode switching, form submission, and clear error feedback on failed authentication.
- **Optimal window finder (`ChargingForm.test.tsx`):** Confirms user input (1–6 hours) triggers the API call and renders the returned window or error state cleanly.
- **Reservations management (`MyReservations.test.tsx`):** Covers empty states, switching between list and calendar views, and reservation cancellation callbacks.

## Additional features
- **Light & Dark mode:** Theme toggle persisted in `localStorage` with `prefers-color-scheme` fallback and matching chart/map styling.
- **Interactive London charger map:** Built with Leaflet & OpenStreetMap and one-click booking prefill.
- **User authentication & password management:** JWT-based registration, login, and password change (`PATCH /api/auth/change-password`), keeping the energy dashboard public while protecting bookings.
- **Available chargers lookup:** Automatic filtering of conflict-free chargers for the optimal charging window (`GET /api/chargers/available`).
