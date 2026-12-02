# Architecture

```
browser ──► frontend (Vite :5173) ──/api, /uploads proxy──► backend (Apache+PHP :80 → host :8080) ──PDO──► db (MySQL :3306 → host :3307)
```

The browser only talks to the Vite origin. Vite proxies `/api/*` and `/uploads/*` to the backend (`API_PROXY`, see `frontend/vite.config.js`), so session cookies are same-origin.

## Repository layout

```
.
├── docker-compose.yml
├── .env.example
├── backend/
│   ├── Dockerfile, docker-entrypoint.sh
│   ├── bin/                  seed.php, demo-data.php, demo-avatars.php (CLI, run on boot)
│   ├── database/             schema.sql, regions.sql, demo/ (gitignored)
│   ├── src/                  shared helpers, loaded by bootstrap.php
│   │   ├── bootstrap.php     env loading, requires every helper, error handler, session, CSRF check
│   │   ├── db.php            db(), q(), row(), rows(), value(), tx(), in_placeholders()
│   │   ├── http.php          ok(), fail(), method(), input(), str_in(), int_in(), query_*()
│   │   ├── auth.php          sessions, current_user(), require_user(), public_user()
│   │   ├── settings.php      admin-editable settings with defaults
│   │   ├── booking.php       quote(), availability, expiry, owner_balance()
│   │   ├── payment.php       reconcile_payment(), apply_payment()
│   │   ├── doku.php          DOKU SNAP client (token, signature, QR, query)
│   │   ├── upload.php        save_image(), delete_upload()
│   │   └── regions.php       region_path(), random_village()
│   └── public/               Apache document root
│       ├── api/**.php        one file per endpoint (URL = file path)
│       └── uploads/          user uploads (Docker volume)
└── frontend/
    ├── index.html            loads Figtree and Material Icons fonts
    └── src/
        ├── main.jsx          providers: Theme, Router, Toast, Auth
        ├── App.jsx           layout (Navbar, AuthDialog, routes, Footer) and route table
        ├── api.js            api()/post()/useApi() and formatters
        ├── auth.jsx          AuthProvider, useAuth, RequireRole, homeFor
        ├── theme.js          MUI theme
        ├── components/       shared UI
        └── pages/            one file per page; owner/, seeker/, admin/ subfolders
```

## Request lifecycle (backend)

1. Apache maps `/api/owner/rooms/save.php` straight to `backend/public/api/owner/rooms/save.php`. There is no router.
2. The endpoint's first line requires `src/bootstrap.php`. Bootstrap:
   - loads `.env` and all helpers,
   - installs an exception handler that turns `HttpError` into `{"error": "..."}` with its status, and anything else into a 500 with a generic Indonesian message (details go to the error log),
   - starts the PHP session (`KOSTSESSID`, HttpOnly, SameSite=Lax),
   - for non-GET requests, requires the header `X-Requested-With: fetch` (CSRF guard). Endpoints that receive external callbacks define `SKIP_CSRF` before requiring bootstrap.
3. The endpoint calls `method('POST')`, `require_user('owner')`, validates input with `str_in`/`int_in`, queries with `q`/`row`/`rows`/`value`, and ends with `ok($data)` or `fail($message, $status)`.

## Frontend flow

- `AuthProvider` loads `auth/me.php` (current user or `null`) and `config.php` (fee %, payment window, minimum withdrawal, demo flags) once on startup. `user === undefined` means still loading.
- Data fetching uses `useApi(path, params)`, which returns `{ data, error, loading, reload, setData }`. Mutations use `post(path, body)`. Both throw/return the backend's `error` message, which pages show with `useToast()`.
- Protected routes are wrapped in `RequireRole`. Guests are sent home and the login modal opens. Users with the wrong role are sent to their own home (`homeFor`).
- Login and registration are a modal (`components/AuthDialog.jsx`) opened with `openAuth('login' | 'register', { role, from, required })`. `/login` and `/register?role=owner` routes exist only to open that modal from links.
