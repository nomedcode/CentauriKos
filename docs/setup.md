# Setup and operations

## Run

```bash
cp .env.example .env
docker compose up -d --build
```

| Service | URL | Notes |
| --- | --- | --- |
| frontend | http://localhost:5173 | Vite dev server with HMR. Proxies `/api` and `/uploads` to the backend. |
| backend | http://localhost:8080/api/... | Apache + PHP. Source is bind-mounted, so PHP edits apply immediately. |
| db | 127.0.0.1:3307 | MySQL 8.4. Data lives in the `db_data` volume. |

Uploaded files live in the `uploads` volume at `backend/public/uploads/`, served as `/uploads/...`.

## Environment (`.env`)

| Variable | Purpose |
| --- | --- |
| `APP_ORIGIN` | Public origin of the web app. `https://` makes the session cookie `Secure`. |
| `DEMO_MODE` | `1` seeds demo accounts/data and enables the fake QR and **Bayar (Demo)** button while DOKU is not configured. |
| `DB_NAME`, `DB_USER`, `DB_PASS`, `DB_ROOT_PASS` | MySQL credentials (shared by the db and backend containers). |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | First admin, created on boot if no admin exists. |
| `DOKU_*` | DOKU SNAP QRIS credentials. Leave empty to use demo payments. See comments in `.env.example`. |
| `DOKU_NOTIFICATION_URL` | Public URL for DOKU callbacks. Defaults to `APP_ORIGIN/api/payments/doku-notify.php`. |

## Accounts

- **Admin:** `ADMIN_EMAIL` / `ADMIN_PASSWORD` (default `admin@kost.local` / `admin12345`).
- **Demo (when `DEMO_MODE=1`):** owners `pemilik@kost.local` … `pemilik6@kost.local`, seekers `pencari@kost.local` … `pencari16@kost.local`, password `password123`.

## Boot sequence

The backend container's `docker-entrypoint.sh` runs `bin/seed.php`, then fixes ownership of `public/uploads`, then starts Apache.

`bin/seed.php`:

1. Waits for MySQL.
2. Creates the admin if none exists.
3. In demo mode and with an empty `kos` table, runs `bin/demo-data.php` (40 kos with photos, rooms, bookings, reviews).
4. In demo mode, runs `bin/demo-avatars.php` (profile photos for `@kost.local` users that have none).

Demo source files live in `backend/database/demo/` (`kos.json`, `photos/`, `avatars/`). This folder is **gitignored**. Without it, only the accounts are created. Ask a teammate for a copy.

## Database

There is **no migration tool**. MySQL runs every file in `backend/database/` (mounted at `/docker-entrypoint-initdb.d`) only when the `db_data` volume is first created, in alphabetical order:

- `regions.sql`: the `regions` table, 91,599 Indonesian regions (Kepmendagri 2025, from cahyadsn/wilayah, MIT).
- `schema.sql`: all app tables plus default facilities and settings.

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

# Run one-off PHP with the app helpers loaded
docker compose exec -T backend php <<'EOF'
<?php
require '/var/www/html/src/bootstrap.php';
var_dump(value('SELECT COUNT(*) FROM kos'));
EOF

# Logs
docker compose logs -f backend

# Production build check for the frontend
cd frontend && npm run build
```

## Payments (DOKU QRIS)

Fill the `DOKU_*` variables to use the real DOKU sandbox or production. Until they are set and `DEMO_MODE=1`, the payment dialog shows a demo QR plus a **Bayar (Demo)** button (`payments/demo-pay.php`). DOKU must be able to reach `DOKU_NOTIFICATION_URL` for callbacks. Polling via `payments/reconcile.php` works without callbacks. See [domain.md](domain.md#payments).
