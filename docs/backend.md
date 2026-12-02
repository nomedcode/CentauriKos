# Backend

PHP 8.5, no framework, no Composer packages. Code is procedural: small helper functions in `backend/src/`, and one file per endpoint in `backend/public/api/`.

## Writing an endpoint

Create `backend/public/api/<area>/<action>.php`. The URL is the file path.

```php
<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';   // one dirname level per folder below public/
method('POST');

$user = require_user('owner');                        // no args = any signed-in user
$kosId = int_in('kos_id', 1);                          // required int, min 1
$name = str_in('name', 100, true, 'Nama tipe kamar');  // required string, max 100, label for errors
$note = str_in('note', 1000);                          // optional: returns null when empty

if (!value('SELECT id FROM kos WHERE id = ? AND owner_id = ?', [$kosId, $user['id']])) {
    fail('Kos tidak ditemukan', 404);
}
q('INSERT INTO room_types (kos_id, name) VALUES (?, ?)', [$kosId, $name]);
ok(['id' => (int) db()->lastInsertId()]);
```

Rules:

- **Always scope by ownership** (`owner_id = ?`, `find_booking($id, $user)`) and return 404 for rows the user doesn't own.
- GET endpoints read `query_str()` / `query_int()`. POST endpoints read a JSON body via `input()`, `str_in()`, `int_in()`. Multipart uploads use `$_FILES` + `save_image()`.
- Error messages are user-facing **Bahasa Indonesia**. Use 422 for validation, 404 for not found or not owned, 409 for state conflicts, 403 for forbidden.
- Use `tx(fn)` with `SELECT ... FOR UPDATE` when a check and a write must be atomic (approving a booking, applying a payment).
- `ok()` and `fail()` never return (`never` type). Code after them doesn't run.
- Keep comments minimal. Don't add abstractions for one endpoint.
- Settings: `setting('platform_fee_percent')`. Add new keys to `SETTING_DEFAULTS` and `public_settings()` if the frontend needs them.

## Helper reference

| Helper | Purpose |
| --- | --- |
| `q($sql, $params)` | Prepared statement, returns `PDOStatement` |
| `row()`, `rows()`, `value()` | First row (or `null`), all rows, first column of the first row |
| `tx(callable)` | Transaction; rolls back on exception, returns the callable's value |
| `in_placeholders($values)` | `?, ?, ?` for `IN (...)` |
| `method(...$m)` | 405 unless the request method matches |
| `input()` | Decoded JSON body (falls back to `$_POST`) |
| `str_in($key, $max, $required, $label)` | Trimmed string or `null`; 422 on missing or too long |
| `int_in($key, $min, $max, $required, $label)` | Validated int or `null` |
| `query_str($key)`, `query_int($key, $default)` | Query-string readers |
| `ok($data)`, `fail($msg, $status)` | JSON response / throw `HttpError` |
| `require_user(...$roles)`, `current_user()` | 401/403 guard, or nullable current user |
| `public_user($user)` | Safe user shape for responses (no password hash) |
| `save_image($file, $folder)` | Validates JPG/PNG/WEBP ≤ 5MB, saves to `/uploads/<folder>/<random>.<ext>`, returns the public path |
| `delete_upload($path)` | Deletes a file under `/uploads/` |
| `quote()`, `available_units()`, `expire_overdue()`, `find_booking()`, `format_booking()`, `owner_balance()` | Booking domain, see [domain.md](domain.md) |
| `region_path($code)` | Region names for a kelurahan code, or `null` if invalid |
| `demo_mode()`, `doku_configured()` | Feature flags |

## Endpoint reference

Auth column: `public` = no login; `optional` = response varies when signed in; `user` = any signed-in user; otherwise the required role(s). All POST endpoints need the `X-Requested-With: fetch` header except `payments/doku-notify.php`.

| Endpoint | Method | Auth | Purpose |
| --- | --- | --- | --- |
| `config.php` | GET | public | Fee %, payment window, min withdrawal, `payments_enabled`, `demo_mode` |
| `facilities.php` | GET | public | Facility list |
| `regions.php` | GET | public | Provinces, or children of `?parent=` |
| `newsletter/subscribe.php` | POST | public | `{email}` |
| `auth/me.php` | GET | optional | Current user or `null` |
| `auth/login.php` | POST | public | `{email, password}` → user |
| `auth/register.php` | POST | public | `{role, name, email, phone, password}` → user |
| `auth/logout.php` | POST | public | |
| `auth/profile.php` | POST | user | Update name, phone, password |
| `auth/avatar.php` | POST | user | Multipart `photo` → user |
| `properties/search.php` | GET | optional | `q, city, type, facilities=1,2, min_price, max_price, available=1, sort, page, limit (≤48)` → `{items, total}` |
| `properties/detail.php` | GET | optional | `?id=` kos with photos, facilities, rooms, reviews, owner |
| `properties/cities.php` | GET | public | Cities with active kos |
| `favorites/list.php` | GET | seeker | |
| `favorites/toggle.php` | POST | seeker | `{kos_id}` → `{is_favorite}` |
| `bookings/quote.php` | GET | public | `?room_type_id, months, start_date` → price breakdown |
| `bookings/create.php` | POST | seeker | `{room_type_id, months, start_date, note}` |
| `bookings/list.php` | GET | seeker, owner, admin | Scoped to the caller |
| `bookings/detail.php` | GET | user | `?id=`; must be a party to the booking, or admin |
| `bookings/approve.php` / `reject.php` | POST | owner | `{id}` |
| `bookings/cancel.php` | POST | seeker | `{id}`; only `pending` / `awaiting_payment` |
| `payments/create.php` | POST | seeker | `{booking_id}` → QR payment |
| `payments/reconcile.php` | POST | seeker, owner, admin | Re-check payment status |
| `payments/demo-pay.php` | POST | seeker | Demo mode only |
| `payments/doku-notify.php` | POST | public | DOKU callback |
| `reviews/create.php` | POST | seeker | Paid booking only, one review each |
| `owner/stats.php` | GET | owner | Dashboard numbers |
| `owner/properties/list.php` | GET | owner | |
| `owner/properties/save.php` | POST | owner | Create/update kos; `{id?, name, type, region_code, postal_code, address, description, rules, facilities[], status}` |
| `owner/properties/delete.php` | POST | owner | `{id}` |
| `owner/photos/upload.php` / `delete.php` / `reorder.php` | POST | owner | Kos photos |
| `owner/rooms/save.php` / `delete.php` | POST | owner | Room types |
| `owner/bank.php` | POST | owner | Bank account → user |
| `owner/withdrawals/list.php` | GET | owner | Balance + history + `min_withdrawal` |
| `owner/withdrawals/request.php` | POST | owner | `{amount}` |
| `admin/stats.php` | GET | admin | |
| `admin/users/list.php`, `toggle.php` | GET/POST | admin | |
| `admin/properties/list.php`, `status.php` | GET/POST | admin | Suspend/activate kos |
| `admin/withdrawals/list.php`, `process.php` | GET/POST | admin | Mark paid/rejected |
| `admin/facilities/save.php`, `delete.php` | POST | admin | |
| `admin/settings/save.php` | POST | admin | Fee %, payment window, min withdrawal |

Quick test from the host:

```bash
curl -s 'http://localhost:8080/api/properties/search.php?city=Jakarta%20Selatan&limit=2'
```

Session-authenticated calls are easiest from the browser console on http://localhost:5173 using `fetch` with `X-Requested-With: fetch`.
