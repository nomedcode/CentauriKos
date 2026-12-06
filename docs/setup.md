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
| `DEMO_PASSWORD` | Password of the seeded demo accounts, default `password123`. Deployments use a generated one. |
| `DOKU_*` | DOKU SNAP QRIS credentials. Leave empty to use demo payments. See comments in `.env.example`. |
| `DOKU_NOTIFICATION_URL` | Public URL for DOKU callbacks. Defaults to `APP_ORIGIN/api/payments/doku-notify`. |

## Accounts

- **Admin:** `ADMIN_EMAIL` / `ADMIN_PASSWORD` (default `admin@kost.local` / `admin12345`).
- **Demo (when `DEMO_MODE=1`):** owners `pemilik@kost.local` … `pemilik6@kost.local`, seekers `pencari@kost.local` … `pencari16@kost.local`, password `password123`.

## Boot sequence

The backend container runs `npm run migrate`, then `npm run seed`, then `npm run dev`. If a migration fails, the container stops before the server starts (`docker compose logs backend`).

`npm run seed` (`src/scripts/seed.ts` → `seed-runner.ts`):

1. Waits for MySQL.
2. Creates the admin if none exists.
3. In demo mode, on a database without kos and without the demo accounts, runs `demo-data.ts` in one transaction (demo users, kos with photos, rooms, bookings, reviews).
4. In demo mode, runs `demo-avatars.ts` (profile photos for `@kost.local` users that have none).

It never changes existing users, passwords or data. Files are written through the storage driver, so the same code seeds S3 when `STORAGE_DRIVER=s3`.

Demo catalog: `backend/database/demo/` (`kos.json`, `photos/`, `avatars/`, **gitignored**, ask a teammate) when present; otherwise the committed fixture `backend/database/fixtures/demo-catalog.json` (12 kos) with generated placeholder photos. Either way a fresh install has a usable marketplace.

## Database

`regions.sql` and `schema.sql` are the **frozen baseline**. MySQL runs them (mounted at `/docker-entrypoint-initdb.d`) only when the `db_data` volume is first created:

- `regions.sql`: the `regions` table, 91,599 Indonesian regions (Kepmendagri 2025, from cahyadsn/wilayah, MIT).
- `schema.sql`: all app tables plus default facilities and settings.

`npm run migrate` also creates the baseline on an empty database (this is how Aurora is initialized), then applies pending migrations.

MySQL runs in UTC (`--default-time-zone=+00:00` in `docker-compose.yml`), and the app stores every DATETIME in UTC. Databases created before 2026-12-06 stored Jakarta time. Convert them once with:

```bash
set -a && . ./.env && set +a
docker compose exec -T db mysql -u"$DB_USER" -p"$DB_PASS" "$DB_NAME" < backend/database/manual/2026-12-06-utc-datetimes.sql
docker compose up -d db   # picks up the UTC default time zone
```

### Migrations

Every schema change after the baseline is a file `backend/database/migrations/NNNN_short_name.sql` (4-digit number, lowercase, underscores). `src/db/migrate.ts`:

- applies pending files in order, each once, and records `id`, `checksum` (SHA-256, line endings normalized) and `applied_at` in `schema_migrations`;
- refuses to run if an already applied file was edited (put the fix in a new migration);
- holds a MySQL named lock, so two runners (two containers, two deploys) never migrate at the same time;
- treats a database that has the baseline but no `schema_migrations` table yet as "at baseline" and applies every migration.

Workflow:

1. Add `backend/database/migrations/<next number>_<name>.sql` with the change (prefer additive, backward-compatible steps; see [CONTRIBUTING.md](../CONTRIBUTING.md#4-database-migration)).
2. Update the repository `…Row` interface, mapper and types.
3. `docker compose restart backend` (or `cd backend && DB_HOST=127.0.0.1 DB_PORT=3307 npm run migrate`) and test.
4. Optional: `cd backend && npm run test:integration` (uses the compose MySQL root account on 127.0.0.1:3307).

Don't edit `schema.sql` for new changes: fresh installs get them from the migrations.

### Recovering from a failed migration

MySQL DDL is not transactional: if statement 3 of a migration fails, statements 1–2 stay applied and the migration is **not** recorded.

1. Read the error (`docker compose logs backend`, or `/aws/lambda/centaurikos-db-init` on AWS). Nothing after the failed migration ran.
2. Locally, the quickest fix is usually: correct the file (it was never recorded, so editing it is allowed), then reset (`docker compose down -v && docker compose up -d`) or undo the applied statements by hand and restart.
3. On a shared or deployed database, don't reset. Make the migration safe to re-run (`IF NOT EXISTS`/`IF EXISTS`, or check `information_schema` first), or undo the partial statements by hand, then deploy again. A recorded migration is never re-run.
4. `Incomplete baseline` means the first initialization was cut off: drop and recreate the database if it holds no data yet.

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
