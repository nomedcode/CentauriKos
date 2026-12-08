# Domain

## Roles

![Use case diagram: Pengunjung, Pencari Kos, Pemilik Kos, Admin and DOKU](diagrams/use-case.svg)

Use case list and relations: [use-cases.md](use-cases.md).

| Role | Can |
| --- | --- |
| `seeker` (pencari) | Search, favorite, request bookings, pay, cancel unpaid bookings, review paid bookings |
| `owner` (pemilik) | Manage kos, photos, room types; approve/reject bookings; see balance; request withdrawals |
| `admin` | Dashboard, users (activate/deactivate), kos moderation (suspend), transactions, withdrawals, facilities, settings |

Users register as seeker or owner. Admins are created by `npm run seed` only.

## Data model

Tables and columns are snake_case. Repositories map them to camelCase, so the API and the rest of the code use `priceMonthly` for `price_monthly`.

![Entity relationship diagram of the CentauriKos tables](diagrams/erd.svg)

Generated from `backend/database/schema.sql` by `docs/diagrams/generate_erd.py` (crow's foot notation; header colours follow the use case groups). The `regions` reference table from `regions.sql` is not drawn: `kos.region_code` points at it without a foreign key. Rerun the script after a schema change.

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
| `settings` | Key/value overrides of `SETTING_DEFAULTS` in `modules/settings/settings.service.ts` |
| `regions` | Indonesian administrative regions (read-only reference data) |

## Booking lifecycle

```
pending ──owner approves──► awaiting_payment ──QRIS paid──► paid
   │                             │
   ├─owner rejects──► rejected   ├─seeker cancels──► cancelled
   └─seeker cancels─► cancelled  └─payment_due_at passes──► expired
```

- **Create** (`bookings/create`): the seeker picks a room type, start date and months. The price is quoted and stored on the booking.
- **Approve** (`bookings/approve`): needs a free unit. Sets `paymentDueAt = now + paymentWindowHours` (default 24).
- **Occupancy:** a unit counts as taken by bookings in `awaiting_payment` or `paid` whose `end_date` is in the future (`roomRepository.countOccupiedUnits`). `availableUnits = totalUnits − occupied`.
- **Expiry:** `expireOverdueBookings()` (`bookings/booking-expiry.ts`) runs lazily when bookings are read. Before expiring, it reconciles pending payments with DOKU, so a late payment that did go through still wins.
- Months are added with day clamping (`addMonths` in `helpers/date.ts`: Jan 31 + 1 month = Feb 28/29).

## Fees and money

- All amounts are integer Rupiah.
- `calculateQuote(priceMonthly, months, fee%)` (`bookings/pricing.ts`): `subtotal = price × months`, `platformFee = round(subtotal × fee% / 100)`, `total = subtotal + fee`.
- **The seeker pays the fee.** The owner receives the full rent. The default fee is **2.5%** (`platform_fee_percent`, editable in admin settings). Always read it from `config.platformFeePercent` on the frontend or `settingsService.getSettings()` on the backend; never hardcode it.
- **Owner balance** (`withdrawalService.getBalance()`): earned = sum of paid bookings' `subtotal`, minus withdrawals requested or paid.
- **Withdrawals:** the owner requests an amount ≥ `minWithdrawal` (default Rp50.000) and ≤ balance. The admin transfers it manually, then marks it `paid` (with a transfer reference) or `rejected` (with a note).

## Payments

QRIS through DOKU SNAP (`modules/payments/doku.client.ts`).

1. `payments/create` generates a QR for an `awaiting_payment` booking. It reuses a still-valid pending payment if there is one.
2. The frontend `PaymentDialog` renders the QR string with the `qrcode` package and polls `payments/reconcile`.
3. A payment becomes paid via either:
   - **reconcile:** queries DOKU, checks that the amount matches, then calls `applyPayment()` (`payment-reconciler.ts`), or
   - **callback:** `payments/doku-notify` (no auth) looks up the payment by any reference field and reconciles it.
4. `applyPayment()` is idempotent and row-locked. It marks the payment paid and moves the booking to `paid`, even from `expired` or `cancelled`, because the money was received.

Demo mode: references start with `DEMO-`, and `payments/demo-pay` marks them paid.

## Regions and addresses

The kos address uses the standard Indonesian format:

- `regionCode`: kelurahan/desa code `XX.XX.XX.XXXX`. Provinsi `XX`, kota/kabupaten `XX.XX`, kecamatan `XX.XX.XX`.
- `province`, `city`, `district` (kecamatan), `village` (kelurahan/desa): names **resolved on the server** from `regionCode` by `regionService.resolvePath()`. Clients never send names.
- `postalCode`: optional, 5 digits.
- `address`: street, house number, RT/RW, landmark. Shown publicly.

`GET /api/regions` returns provinces. `GET /api/regions?parent=<code>` returns the direct children of a code. The owner form (`LocationFields` in `frontend/src/pages/owner/KosFields.jsx`) cascades four selectors and caches responses in memory.

Region names are normalised: whitespace is trimmed, and "Kota/Kabupaten Administrasi" is dropped, so Jakarta cities read "Jakarta Selatan". Search (`properties/search?q=`) matches name, address, village, district and city. `properties/cities` lists cities that have active kos.
