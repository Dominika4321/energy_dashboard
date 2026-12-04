# UK Energy Dashboard

A web app for electric car owners: see how green the UK energy mix is over the next days, find the cleanest time to charge, and reserve a charger.

- **Live app:** `https://energy-dashboard-3g5z.vercel.app/`
- **API health check:** `https://energy-dashboard-sage-kappa.vercel.app/`

Energy data comes from the [Carbon Intensity API](https://carbon-intensity.github.io/api-definitions/). Clean energy = biomass, nuclear, hydro, wind, solar.

## Structure

```
backend/   Express + TypeScript API, Prisma 8, PostgreSQL
frontend/  React + TypeScript (Vite), Tailwind, Recharts
```

## Run locally

Requirements: Node.js 20+ and a PostgreSQL database (e.g. Neon).

**Backend**

```bash
cd backend
cp .env.example .env      # set DATABASE_URL and JWT_SECRET
npm install
npm run contract:emit     # generate Prisma contract files
npm run seed              # sample chargers
npm run dev               # http://localhost:3001
```

**Frontend**

```bash
cd frontend
npm install
npm run dev               # /api is proxied to http://localhost:3001
```

**Tests**

```bash
cd backend && npm test
cd frontend && npm test
```

## Environment variables

| App      | Variable        | Description                                      |
|----------|-----------------|--------------------------------------------------|
| backend  | `DATABASE_URL`  | PostgreSQL connection string                     |
| backend  | `JWT_SECRET`    | Secret used to sign tokens                       |
| frontend | `VITE_API_URL`  | Backend URL ending in `/api` (production only)   |

## Features

- **Energy mix:** today, tomorrow and the day after, with per-source averages, clean share, a "greenest day" badge and a 30-minute clean-energy forecast chart.
- **Best charging window (1-6 h):** cleanest start/end and average clean share across tomorrow and the day after (may cross midnight), plus chargers free in that window.
- **Reservations:** choose a charger, book, list, cancel, calendar view. Past start times and overlapping slots on the same charger are rejected.
- **Auth:** register, log in, change password (JWT).

## Design decisions

- **Express + Prisma 8 + PostgreSQL:** simple and typed; the data (users, chargers, reservations) is relational.
- **Two separate apps:** backend and frontend are deployed independently on Vercel.
- **Layers:** routes (HTTP + zod validation) → services (logic) → database. Errors carry an HTTP status and are handled in one place.
- **Best window:** sliding window over 30-minute intervals (`hours * 2` intervals).
- **Time zones:** days are computed in UTC. "Next two days" is interpreted as tomorrow and the day after.
- **Incomplete external data:** if the Carbon Intensity API fails, the backend returns 502 and the UI shows an error with a retry button. If there are too few intervals for the requested window, that request fails with 502. Day averages use the intervals that were returned.
- **ESM imports use `.js` extensions** so the compiled code runs on Node/Vercel.

## Tests

Tests focus on the logic where bugs would hurt most:

- **Backend:** best-window calculation, reservation rules (past start, duration, overlaps, ownership), auth and JWT middleware.
- **Frontend:** API clients, auth form, reservation form validation, charging form, reservation list/calendar.

## Known limitations

- The overlap check and the insert are not atomic, so two simultaneous requests could book the same slot. A database-level exclusion constraint would fix this.
- Availability and overlap filtering is done in memory, which is fine at this scale.
- The JWT is stored in `localStorage` (simple, but exposed to XSS).

## Extras

Dark/light mode, responsive layout, charger map, calendar view, clean-energy forecast chart, "greenest day" highlight.