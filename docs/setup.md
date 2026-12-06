# Setup and operations

## Run

```bash
cp .env.example .env
docker compose up -d --build
```

| Service | URL | Notes |
| --- | --- | --- |
| frontend | http://localhost:5173 | Vite dev server with HMR. Proxies `/api` and `/uploads` to the backend. |
| backend | http://localhost:8080/api/... | Node 26 + Hono (`npm run dev`, restarts on file changes). Source is bind-mounted. |
| db | 127.0.0.1:3307 | MySQL 8.4. Data lives in the `db_data` volume. |

Uploaded files live in the `uploads` volume, mounted at `/app/uploads` in the backend container and served as `/uploads/...` (`STORAGE_DRIVER=local`).

You can also run the backend on the host: `cd backend && npm install && DB_HOST=127.0.0.1 DB_PORT=3307 npm run dev`. It reads the root `.env`. Stop the backend container first, or set `PORT` to something else.

## Environment (`.env`)

| Variable | Purpose |
| --- | --- |
| `APP_ORIGIN` | Public origin of the web app. Used for the default DOKU notification URL. |
| `JWT_SECRET` | **Required**, at least 32 characters. Signs login tokens. Changing it signs everyone out. |
| `JWT_EXPIRES_DAYS` | Token lifetime, default `7`. |
| `DEMO_MODE` | `1` seeds demo accounts/data and enables the fake QR and **Bayar (Demo)** button while DOKU is not configured. |
| `DB_NAME`, `DB_USER`, `DB_PASS`, `DB_ROOT_PASS` | MySQL credentials (shared by the db and backend containers). `DB_HOST`/`DB_PORT` are set by docker-compose. |
| `DB_CONNECTION_LIMIT`, `DB_SSL` | Pool size (default 5) and TLS with the Amazon RDS CA (`1`). |
| `STORAGE_DRIVER` | `local` (disk, default) or `s3`. With `s3`, set `S3_BUCKET` and `AWS_REGION`. `UPLOADS_DIR` sets the local folder. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | First admin, created on boot if no admin exists. |
| `DOKU_*` | DOKU SNAP QRIS credentials. Leave empty to use demo payments. See comments in `.env.example`. |
| `DOKU_NOTIFICATION_URL` | Public URL for DOKU callbacks. Defaults to `APP_ORIGIN/api/payments/doku-notify`. |

## Accounts

- **Admin:** `ADMIN_EMAIL` / `ADMIN_PASSWORD` (default `admin@kost.local` / `admin12345`).
- **Demo (when `DEMO_MODE=1`):** owners `pemilik@kost.local` … `pemilik6@kost.local`, seekers `pencari@kost.local` … `pencari16@kost.local`, password `password123`.

## Boot sequence

The backend container runs `npm run seed`, then `npm run dev`.

`npm run seed` (`src/scripts/seed.ts`):

1. Waits for MySQL.
2. Creates the admin if none exists.
3. In demo mode and with an empty `kos` table, runs `demo-data.ts` (40 kos with photos, rooms, bookings, reviews).
4. In demo mode, runs `demo-avatars.ts` (profile photos for `@kost.local` users that have none).

Files are written through the storage driver, so the same command seeds S3 when `STORAGE_DRIVER=s3`.

Demo source files live in `backend/database/demo/` (`kos.json`, `photos/`, `avatars/`). This folder is **gitignored**. Without it, only the accounts are created. Ask a teammate for a copy.

## Database

There is **no migration tool**. MySQL runs every file in `backend/database/` (mounted at `/docker-entrypoint-initdb.d`) only when the `db_data` volume is first created, in alphabetical order:

- `regions.sql`: the `regions` table, 91,599 Indonesian regions (Kepmendagri 2025, from cahyadsn/wilayah, MIT).
- `schema.sql`: all app tables plus default facilities and settings.

MySQL runs in UTC (`--default-time-zone=+00:00` in `docker-compose.yml`), and the app stores every DATETIME in UTC. Databases created before 2026-12-06 stored Jakarta time. Convert them once with:

```bash
set -a && . ./.env && set +a
docker compose exec -T db mysql -u"$DB_USER" -p"$DB_PASS" "$DB_NAME" < backend/database/migrations/2026-12-06-utc-datetimes.sql
docker compose up -d db   # picks up the UTC default time zone
```

When you change the schema:

1. Edit `schema.sql` so fresh installs get it.
2. Apply the same change to existing databases by hand (`ALTER TABLE ...`), and mention it in your commit/PR so teammates can run it too. Or reset (below).

Reset everything (destroys data, reseeds demo data):

```bash
docker compose down -v && docker compose up -d
```

### Handy commands

```bash
# MySQL shell
set -a && . ./.env && set +a
docker compose exec db mysql -u"$DB_USER" -p"$DB_PASS" "$DB_NAME"

# Run one-off TypeScript with the app modules (from backend/, against the Docker DB)
cd backend && DB_HOST=127.0.0.1 DB_PORT=3307 node --input-type=module -e "
import { queryNumber } from '#/db/query.ts'
import { closePool } from '#/db/pool.ts'
console.log(await queryNumber('SELECT COUNT(*) FROM kos'))
await closePool()
"

# Backend checks
cd backend && npm run typecheck && npm test && npm run build

# Logs
docker compose logs -f backend

# Production build check for the frontend
cd frontend && npm run build
```

## Payments (DOKU QRIS)

Fill the `DOKU_*` variables to use the real DOKU sandbox or production. Until they are set and `DEMO_MODE=1`, the payment dialog shows a demo QR plus a **Bayar (Demo)** button (`payments/demo-pay`). DOKU must be able to reach `DOKU_NOTIFICATION_URL` for callbacks. Polling via `payments/reconcile` works without callbacks. See [domain.md](domain.md#payments).
