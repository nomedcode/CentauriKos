# Centauri Kos developer docs

Centauri Kos is a marketplace for monthly kos (boarding house) rentals in Indonesia. Owners list kos and room types, seekers book and pay with QRIS (DOKU), and admins moderate and pay out owner balances.

![Home page](screenshots/home.png)

| Doc | Read it when |
| --- | --- |
| [setup.md](setup.md) | Running the stack, demo accounts, resetting or changing the database |
| [architecture.md](architecture.md) | Getting the big picture: services, folders, how a request flows |
| [domain.md](domain.md) | Working on bookings, payments, fees, balances, regions |
| [backend.md](backend.md) | Adding or changing an endpoint (routes → controller → service → repository); endpoint reference |
| [deployment.md](deployment.md) | Deploying the backend to AWS Lambda with Aurora MySQL and S3 |
| [frontend.md](frontend.md) | Adding pages, routes, forms, or UI components |
| [conventions.md](conventions.md) | Code and UI style rules, commits, how to verify changes |
| [screenshots.md](screenshots.md) | What every main page looks like, per role |

## Stack at a glance

- **Backend:** TypeScript on Node 26 with Hono, mysql2 (raw SQL) and zod, deployed to AWS Lambda. MySQL 8.4 locally, Aurora Serverless v2 (MySQL) in production. JWT bearer auth, S3 presigned uploads.
- **Frontend:** React 19 + Vite + MUI v9 + React Router v7. Indonesian (Bahasa Indonesia) UI.
- **Runtime (dev):** everything runs under `docker compose` (db, backend, frontend).
- **Roles:** `owner` (pemilik kos), `seeker` (pencari kos), `admin`.

## Quick start

```bash
cp .env.example .env
docker compose up -d --build
```

Open http://localhost:5173 and sign in as `pemilik@kost.local` or `pencari@kost.local` with password `password123` (demo mode), or as the admin from `.env`.
