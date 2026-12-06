# Screenshots

Desktop screenshots at 1600×900 taken from the demo data (`DEMO_MODE=1`). The files are in [`screenshots/`](screenshots/).

To retake them after UI changes (the stack must be running with demo data):

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --remote-debugging-port=9340 --user-data-dir=/tmp/kost-shots about:blank &
set -a && . ./.env && set +a
node docs/screenshots/capture.mjs 9340 docs/screenshots
```

The script signs in as each demo role and saves every page below. It logs out at the end and doesn't change any data, except that the new-kos wizard is filled in but never submitted.

## Guest

### Home: hero search, categories, kos rows

`/`

![Home: hero search, categories, kos rows](screenshots/home.png)

### Search with filters and infinite scroll

`/search`

![Search with filters and infinite scroll](screenshots/search.png)

### Kos detail: photos, rooms, facilities, owner

`/properties/:id`

![Kos detail: photos, rooms, facilities, owner](screenshots/kos-detail.png)

### Login modal

`/login`

![Login modal](screenshots/login.png)

### Registration onboarding, role step

`/register`

![Registration onboarding, role step](screenshots/register.png)

## Seeker (`pencari@kost.local`)

### My bookings

`/bookings`

![My bookings](screenshots/seeker-bookings.png)

### Booking detail: status stepper, price breakdown, review

`/bookings/:id`

![Booking detail: status stepper, price breakdown, review](screenshots/booking-detail.png)

### Favorites

`/favorites`

![Favorites](screenshots/seeker-favorites.png)

## Owner (`pemilik@kost.local`)

### Dashboard

`/console/owner`

![Dashboard](screenshots/owner-dashboard.png)

### My kos

`/console/owner/properties`

![My kos](screenshots/owner-kos-list.png)

### New kos wizard, location step with region selectors

`/console/owner/properties/new`

![New kos wizard, location step with region selectors](screenshots/owner-create-location.png)

### Kos overview tab with setup checklist

`/console/owner/properties/:id`

![Kos overview tab with setup checklist](screenshots/owner-kos-overview.png)

### Kos info tab (edit form with sticky save bar)

`/console/owner/properties/:id/info`

![Kos info tab (edit form with sticky save bar)](screenshots/owner-kos-info.png)

### Photos tab: drag and drop upload, reorder, cover

`/console/owner/properties/:id/photos`

![Photos tab: drag and drop upload, reorder, cover](screenshots/owner-kos-photos.png)

### Room types tab

`/console/owner/properties/:id/rooms`

![Room types tab](screenshots/owner-kos-rooms.png)

### Room type form

`/console/owner/properties/:id/rooms/new`

![Room type form](screenshots/owner-room-form.png)

### Incoming bookings

`/console/owner/bookings`

![Incoming bookings](screenshots/owner-bookings.png)

### Balance and withdrawal history

`/console/owner/balance`

![Balance and withdrawal history](screenshots/owner-balance.png)

### Withdraw form

`/console/owner/balance/withdraw`

![Withdraw form](screenshots/owner-withdraw.png)

## Admin

### Dashboard

`/console/admin`

![Dashboard](screenshots/admin-dashboard.png)

### Users

`/console/admin/users`

![Users](screenshots/admin-users.png)

### Kos moderation

`/console/admin/properties`

![Kos moderation](screenshots/admin-properties.png)

### Transactions

`/console/admin/transactions`

![Transactions](screenshots/admin-transactions.png)

### Withdrawals to process

`/console/admin/withdrawals`

![Withdrawals to process](screenshots/admin-withdrawals.png)

### Settings: fee, payment window, minimum withdrawal

`/console/admin/settings`

![Settings: fee, payment window, minimum withdrawal](screenshots/admin-settings.png)
