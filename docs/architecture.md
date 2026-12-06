# Architecture

Development (docker compose):

```
browser ──► frontend (Vite :5173) ──/api, /uploads proxy──► backend (Node + Hono :8080) ──mysql2──► db (MySQL :3306 → host :3307)
```

Production on AWS (details in [deployment.md](deployment.md), runbook in [operations.md](operations.md), diagrams in [architecture.drawio](architecture.drawio)):

```
browser ──► CloudFront ─┬─ /api/*     ──► API Gateway HTTP API ──► Lambda alias "live" (dist/lambda.mjs) ──► Aurora Serverless v2 (MySQL, 0–2 ACU)
                        ├─ /uploads/* ──► S3 media bucket
                        └─ default    ──► S3 frontend bucket (+ CloudFront Function for SPA routes)
browser ──presigned POST──► S3 media bucket (image uploads)
```

The browser only talks to one origin: Vite in development, CloudFront in production. API calls carry `Authorization: Bearer <token>`.

Lambda runs in two private subnets without internet access (S3 through a gateway endpoint), so it can only reach Aurora and S3. Infrastructure is Terraform in two roots: `infra/bootstrap` (persistent: state bucket, OIDC, deploy role, secrets, budget) and `infra/application` (ephemeral: everything above). GitHub Actions deploys and destroys it on demand.

## Repository layout

```
.
├── docker-compose.yml
├── .env.example
├── CONTRIBUTING.md           local workflow, migrations, Lambda and networking rules
├── .github/                  CODEOWNERS; workflows ci.yml, deploy.yml, destroy.yml
├── infra/
│   ├── bootstrap/            Terraform, persistent (state bucket, OIDC, deploy role, secrets, budget)
│   └── application/          Terraform, ephemeral (VPC, Aurora, S3, CloudFront, API, Lambda, monitoring)
├── scripts/deployment/       bootstrap.sh, deploy.sh, destroy.sh, smoke-test.sh, lib.sh
├── backend/
│   ├── package.json          scripts: dev, typecheck, test, test:integration, build, migrate, seed; "#/*" import alias
│   ├── build.ts              esbuild bundles for Lambda → dist/lambda.mjs, dist/init.mjs, dist/database/
│   ├── Dockerfile            local dev image (migrate, seed, then dev server)
│   ├── database/             regions.sql + schema.sql (frozen baseline), migrations/, fixtures/, manual/, demo/ (gitignored)
│   ├── src/
│   │   ├── app.ts            Hono app: middleware, /api routes, error handlers
│   │   ├── routes.ts         every URL prefix → module router
│   │   ├── server.ts         local server; serves /uploads and the local upload receiver
│   │   ├── lambda.ts         Lambda handler (closes the DB pool after every invocation)
│   │   ├── init-lambda.ts    database init Lambda: app user, baseline, migrations, seed
│   │   ├── config/           env.ts (zod-validated env), features.ts
│   │   ├── db/               pool.ts, query.ts (query helpers, transaction), migrate.ts (migration runner)
│   │   ├── middleware/       auth, require-role, demo-mode-only, security-headers, error-handler
│   │   ├── helpers/          validation, date, http-error, token, password, request, money, random, image-type
│   │   ├── storage/          storage driver (local / S3), image upload flow
│   │   ├── modules/          auth, users, settings, regions, facilities, properties, photos, rooms,
│   │   │                     favorites, bookings, payments, reviews, withdrawals, dashboard, newsletter, uploads
│   │   └── scripts/          migrate.ts, seed.ts, seed-runner.ts, demo-data.ts, demo-png.ts, demo-avatars.ts
│   ├── test/                 vitest unit tests; integration/ runs against a real MySQL
│   └── uploads/              local uploads (Docker volume, gitignored)
└── frontend/
    ├── index.html            loads Figtree and Material Icons fonts
    └── src/
        ├── main.jsx          providers: Theme, Router, Toast, Auth
        ├── App.jsx           layout (Navbar, AuthDialog, routes, Footer) and route table
        ├── api.js            api()/post()/useApi()/uploadImage(), token storage, formatters
        ├── auth.jsx          AuthProvider, useAuth, RequireRole, homeFor
        ├── theme.js          MUI theme
        ├── components/       shared UI
        └── pages/            one file per page; owner/, seeker/, admin/ subfolders
```

## Request lifecycle (backend)

1. A request reaches the Hono app, either from `@hono/node-server` locally or from the Lambda adapter.
2. Middleware for `/api/*`:
   - `security-headers` adds `X-Content-Type-Options: nosniff` and `Cache-Control: no-store`;
   - `auth` reads `Authorization: Bearer <token>`, verifies the JWT and loads the active user into `c.get('user')`, or `null`.
3. `routes.ts` picks the module router, e.g. `/api/owner/rooms` → `ownerRoomRoutes`. Router middleware such as `requireRole('owner')` returns 401/403 if needed.
4. The controller validates the JSON body with `validateJson(schema)` (422 on the first problem), then calls one service function.
5. The service applies the rules and uses repositories, inside `transaction()` when needed. It throws `fail(message, status)` for user-facing errors.
6. The controller returns `c.json(...)`. `error-handler` turns `HttpError` into `{"error": "..."}` with its status, and anything else into a logged 500 with a generic Indonesian message.

See [backend.md](backend.md) for the layer rules and a walkthrough.

## Frontend flow

- `AuthProvider` loads `auth/me` (current user or `null`) and `config` (fee %, payment window, minimum withdrawal, demo flags) once on startup. `user === undefined` means still loading. If `auth/me` returns `null`, a stale token is removed.
- Data fetching uses `useApi(path, params)`, which returns `{ data, error, loading, reload, setData }`. Mutations use `post(path, body)`. Both throw the backend's `error` message, which pages show with `useToast()`.
- Protected routes are wrapped in `RequireRole`. Guests are sent home and the login modal opens. Users with the wrong role are sent to their own home (`homeFor`).
- Login and registration are a modal (`components/AuthDialog.jsx`) opened with `openAuth('login' | 'register', { role, from, required })`. `/login` and `/register?role=owner` routes exist only to open that modal from links.
