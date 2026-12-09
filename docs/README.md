# Centauri Kos developer docs

Centauri Kos is a marketplace for monthly kos (boarding house) rentals in Indonesia. Owners list kos and room types, seekers book and pay with QRIS (DOKU), and admins moderate and pay out owner balances.

![Home page](screenshots/home.png)

| Doc | Read it when |
| --- | --- |
| [setup.md](setup.md) | Running the stack, demo accounts, resetting or changing the database |
| [architecture.md](architecture.md) | Getting the big picture: services, folders, how a request flows |
| [domain.md](domain.md) | Working on bookings, payments, fees, balances, regions; ERD of the database |
| [backend.md](backend.md) | Adding or changing an endpoint (routes → controller → service → repository); endpoint reference |
| [deployment.md](deployment.md) | Understanding the AWS deployment: CloudFront, API Gateway, Lambda, Aurora Serverless v2, Terraform, secrets |
| [operations.md](operations.md) | Bootstrapping AWS, configuring GitHub, deploying, rolling back, destroying, restoring (Bahasa Indonesia) |
| [cost-estimation.md](cost-estimation.md) | Monthly AWS cost and what makes it go up (Bahasa Indonesia) |
| [architecture.drawio](architecture.drawio) | Diagrams: application architecture, CI/CD and infrastructure lifecycle |
| [use-cases.md](use-cases.md) | UML use case diagram, actors, and the UC-01…UC-27 list with endpoints (Bahasa Indonesia) |
| [activity-diagrams.md](activity-diagrams.md) | UML activity diagrams: registration & login, booking & QRIS payment, kos management, withdrawals (Bahasa Indonesia) |
| [abstraction.md](abstraction.md) | Project abstract for the course report: background, goals, planned features, technology (Bahasa Indonesia) |
| [frontend.md](frontend.md) | Adding pages, routes, forms, or UI components |
| [conventions.md](conventions.md) | Code and UI style rules, commits, how to verify changes |
| [screenshots.md](screenshots.md) | What every main page looks like, per role |

## Stack at a glance

- **Backend:** TypeScript on Node 26 with Hono, mysql2 (raw SQL) and zod, deployed to AWS Lambda. MySQL 8.4 locally, Aurora Serverless v2 (MySQL) in production. JWT bearer auth, S3 presigned uploads.
- **Frontend:** React 19 + Vite + MUI v9 + React Router v7. Indonesian (Bahasa Indonesia) UI.
- **Runtime (dev):** everything runs under `docker compose` (db, backend, frontend). No AWS account needed.
- **Production:** Terraform (`infra/`) + GitHub Actions (OIDC, manual deploy/destroy). Schema changes are versioned migrations (`backend/database/migrations/`).
- **Roles:** `owner` (pemilik kos), `seeker` (pencari kos), `admin`.

## Quick start

```bash
cp .env.example .env
docker compose up -d --build
```

Open http://localhost:5173 and sign in as `pemilik@kost.local` or `pencari@kost.local` with password `password123` (demo mode), or as the admin from `.env`.
