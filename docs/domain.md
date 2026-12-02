# Domain

## Roles

| Role | Can |
| --- | --- |
| `seeker` (pencari) | Search, favorite, request bookings, pay, cancel unpaid bookings, review paid bookings |
| `owner` (pemilik) | Manage kos, photos, room types; approve/reject bookings; see balance; request withdrawals |
| `admin` | Dashboard, users (activate/deactivate), kos moderation (suspend), transactions, withdrawals, facilities, settings |

Users register as seeker or owner. Admins are created by `bin/seed.php` only.

## Data model

| Table | Notes |
| --- | --- |
| `users` | `role`, contact info, `avatar`, bank account fields (owners), `is_active` |
| `kos` | Belongs to an owner. `type` = `putra` / `putri` / `campur`. `status` = `active` / `inactive` (owner-hidden) / `suspended` (admin). Address: see [Regions](#regions-and-addresses). |
| `kos_photos` | Ordered by `sort_order`. The first photo is the cover. |
| `facilities`, `kos_facilities` | Admin-managed list (name + Material icon name), many-to-many with kos |
| `room_types` | Belongs to a kos: `price_monthly`, `total_units`, optional `size`. Soft-deleted with `is_deleted`. |
| `bookings` | Seeker + room type, `start_date`, `months` (1–12), `end_date`, price snapshot (`subtotal`, `platform_fee`, `total`), `status` |
| `payments` | QRIS attempts per booking (`reference_no`, `partner_reference_no`, `amount`, `expires_at`, `status`) |
| `reviews` | One per paid booking, rating 1–5 |
| `favorites` | Seeker ↔ kos |
| `withdrawals` | Owner payout requests, processed manually by admin |
| `newsletter_subscribers` | Footer signup emails |
| `settings` | Key/value overrides of `SETTING_DEFAULTS` in `src/settings.php` |
| `regions` | Indonesian administrative regions (read-only reference data) |

## Booking lifecycle

```
pending ──owner approves──► awaiting_payment ──QRIS paid──► paid
   │                             │
   ├─owner rejects──► rejected   ├─seeker cancels──► cancelled
   └─seeker cancels─► cancelled  └─payment_due_at passes──► expired
```

- **Create** (`bookings/create.php`): the seeker picks a room type, start date and months. The price is quoted and stored on the booking.
- **Approve** (`bookings/approve.php`): needs a free unit. Sets `payment_due_at = now + payment_window_hours` (default 24).
- **Occupancy:** a unit counts as taken by bookings in `awaiting_payment` or `paid` whose `end_date` is in the future (`occupied_units()`). `available_units = total_units − occupied`.
- **Expiry:** `expire_overdue()` runs lazily when bookings are read. Before expiring, it reconciles pending payments with DOKU, so a late payment that did go through still wins.
- Months are added with day clamping (`add_months`: Jan 31 + 1 month = Feb 28/29).

## Fees and money

- All amounts are integer Rupiah.
- `quote(price_monthly, months)`: `subtotal = price × months`, `platform_fee = round(subtotal × fee% / 100)`, `total = subtotal + fee`.
- **The seeker pays the fee.** The owner receives the full rent. The default fee is **2.5%** (`platform_fee_percent`, editable in admin settings). Always read it from `config.platform_fee_percent` on the frontend or `setting()` on the backend; never hardcode it.
- **Owner balance** (`owner_balance()`): earned = sum of paid bookings' `subtotal`, minus withdrawals requested or paid.
- **Withdrawals:** the owner requests an amount ≥ `min_withdrawal` (default Rp50.000) and ≤ balance. The admin transfers it manually, then marks it `paid` (with a transfer reference) or `rejected` (with a note).

## Payments

QRIS through DOKU SNAP (`src/doku.php`).

1. `payments/create.php` generates a QR for an `awaiting_payment` booking. It reuses a still-valid pending payment if there is one.
2. The frontend `PaymentDialog` renders the QR string with the `qrcode` package and polls `payments/reconcile.php`.
3. A payment becomes paid via either:
   - **reconcile:** queries DOKU, checks that the amount matches, then calls `apply_payment()`, or
   - **callback:** `payments/doku-notify.php` (CSRF skipped) looks up the payment by any reference field and reconciles it.
4. `apply_payment()` is idempotent and row-locked. It marks the payment paid and moves the booking to `paid`, even from `expired` or `cancelled`, because the money was received.

Demo mode: references start with `DEMO-`, and `payments/demo-pay.php` marks them paid.

## Regions and addresses

The kos address uses the standard Indonesian format:

- `region_code`: kelurahan/desa code `XX.XX.XX.XXXX`. Provinsi `XX`, kota/kabupaten `XX.XX`, kecamatan `XX.XX.XX`.
- `province`, `city`, `district` (kecamatan), `village` (kelurahan/desa): names **resolved on the server** from `region_code` by `region_path()`. Clients never send names.
- `postal_code`: optional, 5 digits.
- `address`: street, house number, RT/RW, landmark. Shown publicly.

`GET /api/regions.php` returns provinces. `GET /api/regions.php?parent=<code>` returns the direct children of a code. The owner form (`LocationFields` in `frontend/src/pages/owner/KosFields.jsx`) cascades four selectors and caches responses in memory.

Region names are normalised: whitespace is trimmed, and "Kota/Kabupaten Administrasi" is dropped, so Jakarta cities read "Jakarta Selatan". Search (`properties/search.php?q=`) matches name, address, village, district and city. `properties/cities.php` lists cities that have active kos.
