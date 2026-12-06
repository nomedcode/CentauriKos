# Backend

TypeScript on Node 26 with [Hono](https://hono.dev), mysql2 (raw SQL) and zod. The same app runs locally (`src/server.ts`) and on AWS Lambda (`src/lambda.ts`, see [deployment.md](deployment.md)).

Node 26 runs `.ts` files directly (type stripping), so there is no compile step in development. Use only erasable TypeScript syntax: no `enum`, no `namespace`, no constructor parameter properties. `tsc` enforces this through `erasableSyntaxOnly`.

## Layout

```
backend/src/
├── app.ts              createApp(): global middleware, /api routes, error handlers
├── routes.ts           the single list of every URL prefix → module router
├── server.ts           local dev server (:8080), serves /uploads and the local upload receiver
├── lambda.ts           Lambda handler
├── config/             env.ts (validated env), features.ts (isDemoMode, isDokuConfigured)
├── db/                 pool.ts (mysql2 pool), query.ts (query helpers + transaction)
├── middleware/         auth (Bearer token → user), require-role, demo-mode-only, security-headers, error-handler
├── helpers/            small reusable functions (validation, dates, errors, tokens, passwords, ...)
├── storage/            file storage: local disk or S3, plus the image upload flow
├── types/app-env.ts    Hono context type (c.get('user'))
├── modules/<domain>/   one folder per domain (see below)
└── scripts/            seed.ts, demo-data.ts, demo-avatars.ts
```

Imports use the `#/` alias for `src/`, e.g. `import { fail } from '#/helpers/http-error.ts'`. It is defined in `package.json` `"imports"` and works natively in Node, `tsc`, esbuild and vitest. Files in the same folder use `./x.ts`. Always write the `.ts` extension.

## Layers

Each domain folder (`modules/bookings/`, `modules/properties/`, …) holds some of:

| File | Responsibility |
| --- | --- |
| `*.routes.ts` | Hono routers. One per audience, e.g. `propertyRoutes`, `ownerPropertyRoutes`, `adminPropertyRoutes`. Role guards go here: `router.use(requireRole('owner'))`. |
| `*.controller.ts` | One handler per endpoint, built with `factory.createHandlers(validateJson(schema), async (c) => ...)`. Reads input and the user, calls **one** service function, returns `c.json(...)`. No SQL, no business rules. |
| `*.service.ts` | Business rules, ownership checks, transactions and user-facing errors (`fail(...)`). Exported as an object, e.g. `bookingService.approve`. |
| `*.repository.ts` | SQL only. Exported as an object of small functions, e.g. `bookingRepository.lockById`. Maps database rows (snake_case `…Row` interfaces) to camelCase objects with `to…()` functions before returning them. |
| `*.presenter.ts` | Turns rows into response JSON (number casting, hiding fields), e.g. `toPublicUser`, `formatBooking`. |
| `*.types.ts`, `*.schemas.ts` | Row interfaces, zod request schemas. |

Dependencies point downward: routes → controller → service → repository/presenter. Services may use other modules' services and repositories. Repositories never import services.

`routes.ts` mounts every router at its URL prefix, so it is the place to see the whole API.

## Adding an endpoint

Example: `POST /api/owner/rooms/duplicate` that copies a room type.

1. **Repository.** Add the SQL in `modules/rooms/room.repository.ts`:

   ```ts
   async duplicate(id: number): Promise<number> {
     const result = await execute(
       `INSERT INTO room_types (kos_id, name, size, description, price_monthly, total_units)
        SELECT kos_id, CONCAT(name, ' (salinan)'), size, description, price_monthly, total_units
        FROM room_types WHERE id = ?`,
       [id],
     )
     return result.insertId
   },
   ```

2. **Service.** Add the rules in `modules/rooms/room.service.ts`:

   ```ts
   async function duplicate(ownerId: number, roomId: number): Promise<number> {
     const room = await roomRepository.findOwned(roomId, ownerId)
     if (!room) {
       fail('Tipe kamar tidak ditemukan', 404)
     }
     return roomRepository.duplicate(room.id)
   }
   // ...and add it to `export const roomService = { ... }`
   ```

3. **Controller.** Validate input and call the service in `modules/rooms/room.controller.ts`:

   ```ts
   const duplicateRoomSchema = z.object({
     id: requiredInt('id', { min: 1 }),
   })

   export const duplicate = factory.createHandlers(validateJson(duplicateRoomSchema), async (c) => {
     const id = await roomService.duplicate(currentUser(c).id, c.req.valid('json').id)
     return c.json({ id })
   })
   ```

4. **Route.** Add it to `modules/rooms/room.routes.ts` (the router already has `requireRole('owner')`):

   ```ts
   ownerRoomRoutes.post('/duplicate', ...roomController.duplicate)
   ```

5. **Check.** Run `npm run typecheck`, then call the endpoint (see [Calling the API](#calling-the-api)).

## Rules

- **Always scope by ownership** (`owner_id = ?`, `bookingService.findForUser(id, user)`) and return 404 for rows the user doesn't own.
- **Status codes:** 422 validation, 401 not signed in, 403 wrong role, 404 not found or not owned, 409 state conflict.
- **Errors** are user-facing **Bahasa Indonesia**. Throw them with `fail(message, status)`, which never returns. Unexpected errors become a 500 with a generic message and are logged.
- **Transactions:** wrap a check plus a write that must be atomic in `transaction(async () => { ... })` and lock rows with `... FOR UPDATE` (see `bookingService.approve`, `applyPayment`). Every repository call inside the callback automatically uses the transaction's connection (AsyncLocalStorage). Nested calls join the outer transaction.
- **SQL:** always use `?` placeholders. Arrays expand for `IN (?)`. Guard against empty arrays.
- **Naming: snake_case in the database, camelCase everywhere else.**
  - SQL uses the real column names (`SELECT kos_id, created_at ...`, `AS owner_name`), and `query()` returns rows exactly as MySQL sends them, keyed by column name. Nothing is converted automatically.
  - Each repository declares a private `…Row` interface that matches the SQL result (snake_case) and a `to…(row)` function that maps it to the exported camelCase type, e.g. `BookingRow` → `toBooking()` → `Booking`. Repositories return only the mapped objects, so services never see snake_case. When you add a column, add it to the `…Row` interface, the mapper and the exported type.
  - Rows without snake_case columns (e.g. `SELECT id, name, icon`) can be returned as they are.
  - Request bodies, query parameters and responses are camelCase (`{ roomTypeId, startDate }`, `?minPrice=`).
  - Values stay as they are: status values (`awaiting_payment`), setting keys in the `settings` table (`platform_fee_percent`) and upload purposes (`kos_photo`) are data, not field names.
  - Third-party payloads follow their own spec: DOKU's request and response fields and S3's presigned POST fields are not renamed.
- **Request types are strict:** bodies are JSON, so text fields must be strings and numeric fields must be numbers (`"3"` is rejected with "X harus berupa angka"). Query parameters are always strings; read them with `queryString`/`queryInt`.
- **Time zones: the server is UTC only.**
  - Every DB connection runs `SET time_zone = '+00:00'`, so `NOW()`/`CURDATE()` and DATETIME columns are UTC.
  - mysql2 returns DATETIME columns as JS `Date` objects (typed as `Date` in row interfaces) and writes `Date` parameters as UTC. Responses therefore carry ISO strings like `"2026-12-06T09:55:35.000Z"`, and the frontend shows them in the visitor's time zone (`formatDate`/`formatDateTime` in `frontend/src/api.js`).
  - DATE columns (`start_date`, `end_date`) are plain `"YYYY-MM-DD"` calendar dates with no time zone. Do calendar math with `helpers/date.ts` (`todayUtc`, `addDays`, `addMonths`, `isValidDate`).
  - Never format times in a local zone on the server.
- **Lists are always paged** (see [Pagination](#pagination)). Never return a whole table and never cap a list silently with a fixed `LIMIT`.
- **Settings:** `settingsService.getSettings()` reads the table on every call (no cache across Lambda invocations). To add one, add its table key and default to `SETTING_COLUMNS` and the field to `Settings` in `settings.service.ts`.
- **No module-level state** besides caches that are safe to lose (Lambda reuses or discards instances at any time).
- Keep comments for the *why*. Prefer clear names over comments.

## Helper reference

| Helper | Purpose |
| --- | --- |
| `query<T>(sql, params)`, `queryOne`, `queryValue`, `queryNumber` (`db/query.ts`) | All rows, first row or `null`, first column, first column as a number. Rows are keyed by column name (snake_case) |
| `execute(sql, params)` | INSERT/UPDATE/DELETE → `{ affectedRows, insertId }` |
| `transaction(fn)` | Runs `fn` in a transaction; rolls back on throw |
| `fail(message, status)` (`helpers/http-error.ts`) | Throws a user-facing `HttpError` |
| `requiredString(label, max)`, `optionalString(label, max)` (`helpers/validation.ts`) | Trimmed string. Empty optional → `null`. Messages: "X wajib diisi", "X maksimal N karakter" |
| `requiredInt(label, {min, max})`, `optionalInt(...)` | JSON integer (not a string). Missing optional → `null`. "X harus berupa angka", "X di luar batas yang diizinkan" |
| `idList(label)` | Array of positive integer ids, duplicates removed, missing → `[]`. "X tidak valid" |
| `validateJson(schema)` | Hono middleware; first problem → 422. Use `c.req.valid('json')` in the handler |
| `queryString(c, key)`, `queryInt(c, key, fallback)` (`helpers/request.ts`) | Lenient query-string readers |
| `readSort(c, columns, options)`, `orderBy(...)` (`helpers/sorting.ts`) | Allowlisted `?sort=&dir=` → ORDER BY clause with a unique tiebreaker |
| `readColumnFilters(c, columns)`, `columnFilterClause(...)` (`helpers/column-filters.ts`) | Allowlisted per-column filter parameters → WHERE conditions and params |
| `readPage(c, defaultLimit, maxLimit)`, `pageRequest(page, limit)`, `toPage(items, total, page)` (`helpers/pagination.ts`) | Read `?page`/`?limit` into `{ page, limit, offset }`; wrap a page as `{ items, total, page, pages }` |
| `requireRole(...roles)`, `currentUser(c)` (`middleware/require-role.ts`) | Route guard (no roles = any signed-in user); the guarded user in a handler |
| `c.get('user')` | Current user or `null` (set by `middleware/auth.ts` for every request) |
| `createToken(user)`, `verifyToken(token)` (`helpers/token.ts`) | JWT (HS256, `JWT_SECRET`, `JWT_EXPIRES_DAYS`) |
| `hashPassword`, `verifyPassword` (`helpers/password.ts`) | bcrypt; accepts old PHP `$2y$` hashes |
| `todayUtc`, `addDays`, `addMonths`, `isValidDate`, `compactDate`, `toIsoWithOffset` (`helpers/date.ts`) | UTC calendar-date math; `toIsoWithOffset` is the `+00:00` timestamp format DOKU expects |
| `formatRupiah(n)` (`helpers/money.ts`) | `Rp1.500.000` for messages |
| `randomHex(bytes)` (`helpers/random.ts`) | Random codes and file names |
| `createImageUploadTarget`, `claimUploadedImage` (`storage/image-upload.ts`) | Two-step image upload, see below |
| `getStorage()`, `deleteUploadedFile(path)` (`storage/storage.ts`) | Storage driver; delete a `/uploads/...` file |
| `isDemoMode()`, `isDokuConfigured()` (`config/features.ts`) | Feature flags |
| `env` (`config/env.ts`) | Typed, validated environment variables |

## Pagination

Data grows, so every list endpoint returns one page:

- **Request:** `?page=` (from 1) and `?limit=`. Invalid values fall back to the defaults; `limit` is clamped to the endpoint's maximum.
- **Response:** `{ items, total, page, pages }`.

The pattern, controller → service → repository:

```ts
// controller
return c.json(await userService.listForAdmin(filters, readPage(c, USER_PAGE_SIZE)))

// service
const total = await userRepository.countForAdmin(filters)
return toPage(await userRepository.listForAdmin(filters, page), total, page)

// repository: one private WHERE builder shared by the count and the page query
const { where, params } = adminUserWhere(filters)
`... WHERE ${where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`, [...params, page.limit, page.offset]
```

**Sorting:** paged lists accept `?sort=<key>&dir=asc|desc`. The controller lists the allowed keys with their SQL and builds the clause with `readSort` (`helpers/sorting.ts`):

```ts
const USER_SORT_COLUMNS = { name: 'name', createdAt: 'created_at', isActive: 'is_active' }
const USER_SORT = { defaultKey: 'createdAt', defaultDirection: 'desc', tiebreaker: 'id' } as const
readSort(c, USER_SORT_COLUMNS, USER_SORT)   // → "name ASC, id ASC"; unknown keys fall back to the default
```

The SQL only ever comes from the allowlist, so `${sort}` is safe to interpolate into `ORDER BY`. The tiebreaker (a unique column) keeps rows from repeating or vanishing between pages. **Filters:** each searchable column has its own parameter named after the column key (`?seeker=budi&room=deluxe`). The controller allowlists them, and `readColumnFilters` (`helpers/column-filters.ts`) turns them into conditions that the list's WHERE builder appends:

```ts
const BOOKING_FILTER_COLUMNS = {
  seeker: { sql: 's.name', match: 'contains' },   // LIKE '%budi%' (wildcards escaped)
  type: { sql: 'k.type', match: 'equals' },       // = 'putri'
} as const
columns: readColumnFilters(c, BOOKING_FILTER_COLUMNS)  // → { conditions: ['s.name LIKE ?'], params: ['%budi%'] }
```

Only allowlist columns where searching makes sense; dates and amounts are better served by sorting. `q` (one box searching several columns) is still accepted by the lists that had it.

These lists stay unpaged because they are small, bounded reference data that forms need in full:

- `facilities`
- `regions?parent=` (one level of the region tree)
- the rooms and photos of one kos (at most 15 photos)

`properties/cities` is capped by `limit` (default 12, max 50) and searched with `q` instead of being paged.

## Authentication

- `POST /api/auth/login` and `/api/auth/register` return `{ user, token }`. The frontend stores `token` in `localStorage` and sends `Authorization: Bearer <token>` on every request.
- `middleware/auth.ts` verifies the token and loads the user with `is_active = 1` on every request. An invalid or expired token, or a deactivated user, is treated as a guest. Protected routes then return 401 and the frontend drops the token.
- There is no logout endpoint; logging out deletes the token in the browser. Tokens cannot be revoked early. Deactivating a user takes effect immediately because of the per-request check.
- There is no CSRF check: the browser never attaches bearer tokens on its own.

## Uploads

Images never pass through the API (Lambda has a 6 MB request limit):

1. `POST /api/uploads/presign {purpose: 'avatar' | 'kos_photo', kosId?, contentType, size}`
   - Checks permissions, the type (JPG/PNG/WEBP) and the size (≤ 5 MB).
   - Returns `{ key, url, fields }`.
2. The browser POSTs `fields` + `file` as multipart to `url`:
   - an S3 presigned POST in production;
   - the dev-only receiver `/api/uploads/local` with an HMAC-signed policy when `STORAGE_DRIVER=local`.
3. `POST /api/auth/avatar {key}` or `POST /api/owner/photos/upload {kosId, key}`:
   - `claimUploadedImage` checks the key's folder, reads the first bytes to confirm a real image, and rejects keys already in use;
   - then the public path `/uploads/<folder>/<file>` is stored.

The frontend helper is `uploadImage(file, purpose, extra)` in `frontend/src/api.js`. Locally, files live in `UPLOADS_DIR` (the `uploads` Docker volume) and `src/server.ts` serves `/uploads/*`. In production, CloudFront serves `/uploads/*` from the bucket.

## Endpoint reference

Auth column: `public` = no login; `optional` = response varies when signed in; `user` = any signed-in user; otherwise the required role(s). Bodies are JSON.

| Endpoint | Method | Auth | Purpose |
| --- | --- | --- | --- |
| `config` | GET | public | Fee %, payment window, min withdrawal, `paymentsEnabled`, `demoMode` |
| `facilities` | GET | public | Facility list |
| `regions` | GET | public | Provinces, or children of `?parent=` |
| `newsletter/subscribe` | POST | public | `{email}` |
| `auth/me` | GET | optional | Current user or `null` |
| `auth/login` | POST | public | `{email, password}` → `{user, token}` |
| `auth/register` | POST | public | `{role, name, email, phone, password}` → `{user, token}` |
| `auth/profile` | POST | user | Update name, phone, password (`currentPassword`, `newPassword`) |
| `auth/avatar` | POST | user | `{key}` from `uploads/presign` → user |
| `uploads/presign` | POST | user | `{purpose, kosId?, contentType, size}` → `{key, url, fields}` |
| `properties/search` | GET | optional | `q, city, type, facilities=1,2, minPrice, maxPrice, available=1, sort, page, limit (≤48)` → `{items, total, page, pages}` |
| `properties/detail` | GET | optional | `?id=` kos with photos, facilities, rooms, owner, `rating`, `reviewCount` and the first 5 `reviews` |
| `properties/cities` | GET | public | Cities with active kos, most kos first; `q` (name contains), `limit` (default 12, ≤50) |
| `favorites/list` | GET | seeker | Paged (12) |
| `favorites/toggle` | POST | seeker | `{kosId}` → `{isFavorite}` |
| `bookings/quote` | GET | public | `?roomTypeId, months, startDate` → price breakdown |
| `bookings/create` | POST | seeker | `{roomTypeId, months, startDate, note}` |
| `bookings/list` | GET | seeker, owner, admin | Scoped to the caller; `status, kosId, q, code, kos, room, seeker`; paged (20); sort `code, kos, room, seeker, startDate, months, subtotal, total, platformFee, status, createdAt` |
| `bookings/detail` | GET | user | `?id=`; must be a party to the booking, or admin |
| `bookings/approve` / `reject` | POST | owner | `{id}` / `{id, reason}` |
| `bookings/cancel` | POST | seeker | `{id}`; only `pending` / `awaiting_payment` |
| `payments/create` | POST | seeker | `{bookingId}` → QR payment |
| `payments/reconcile` | POST | seeker, owner, admin | `{bookingId}`; re-check payment status |
| `payments/demo-pay` | POST | seeker | Demo mode only |
| `payments/doku-notify` | POST | public | DOKU callback |
| `reviews/list` | GET | optional | `?kosId=` reviews of a visible kos, newest first; paged (5) |
| `reviews/create` | POST | seeker | `{bookingId, rating, comment}`; paid booking only, one review each |
| `owner/stats` | GET | owner | Dashboard numbers and balance |
| `owner/properties/list` | GET | owner | Paged (12) |
| `owner/properties/save` | POST | owner | Create/update kos; `{id?, name, type, regionCode, postalCode, address, description, rules, facilities[], status}` |
| `owner/properties/delete` | POST | owner | `{id}` |
| `owner/photos/upload` | POST | owner | `{kosId, key}` from `uploads/presign` |
| `owner/photos/delete` / `reorder` | POST | owner | `{id}` / `{kosId, ids[]}` |
| `owner/rooms/save` / `delete` | POST | owner | Room types |
| `owner/bank` | POST | owner | Bank account → user |
| `owner/withdrawals/balance` | GET | owner | `{ balance: {earned, withdrawn, pendingWithdrawal, balance}, minWithdrawal }` |
| `owner/withdrawals/list` | GET | owner | Withdrawal history; `q, bank, status`; paged (20); sort `createdAt, amount, bank, status, note` |
| `owner/withdrawals/request` | POST | owner | `{amount}` |
| `admin/stats` | GET | admin | |
| `admin/users/list`, `toggle` | GET/POST | admin | List: `role, q, name, email, phone, isActive`; paged (20); sort `name, email, phone, role, createdAt, isActive` |
| `admin/properties/list`, `status` | GET/POST | admin | List: `q, name, city, owner, type, status`; paged (20); sort `name, type, city, owner, paidBookings, createdAt, status`. Suspend/activate kos |
| `admin/withdrawals/list`, `process` | GET/POST | admin | List: `status` (`all` for every status), `q, owner, bank`; paged (20); sort `createdAt, owner, amount, bank, status, note`. Process: `{id, action: 'paid' \| 'rejected', transferRef?, adminNote?}` |
| `admin/facilities/save`, `delete` | POST | admin | |
| `admin/settings/save` | POST | admin | Fee %, payment window, min withdrawal |

## Calling the API

```bash
# Public
curl -s 'http://localhost:8080/api/properties/search?city=Jakarta%20Selatan&limit=2'

# Signed in
TOKEN=$(curl -s -X POST localhost:8080/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"pemilik@kost.local","password":"password123"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')
curl -s localhost:8080/api/owner/stats -H "Authorization: Bearer $TOKEN"
```

## Scripts

| Command (in `backend/`) | What it does |
| --- | --- |
| `npm run dev` | Local server with reload (`node --watch src/server.ts`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | vitest unit tests in `test/` (dates, pricing, validation, tokens, DOKU signature) |
| `npm run build` | Bundles `src/lambda.ts` into `dist/lambda.mjs` with esbuild |
| `npm run seed` | Creates the admin and, in demo mode, demo data (safe to rerun) |
