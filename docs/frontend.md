# Frontend

React 19 + Vite + MUI v9 + React Router v7. JavaScript (JSX), no TypeScript, no state library. All UI text is Bahasa Indonesia.

## Routes

Defined in `src/App.jsx`. Every page renders between the global `Navbar` and `Footer`.

| Path | Page | Access |
| --- | --- | --- |
| `/` | `Home` (hero, search bar, categories, kos rows, cities) | all |
| `/search` | `Search` (sticky filter sidebar, infinite scroll) | all |
| `/properties/:id` | `KosDetail` | all |
| `/login`, `/register?role=owner` | open the auth modal, then redirect | guests |
| `/terms`, `/privacy` | `Legal` | all |
| `/profile` | `Profile` (avatar upload, details, password) | signed in |
| `/bookings/:id` | `BookingDetail` (status stepper, payment, review) | parties to the booking |
| `/favorites`, `/bookings` | seeker pages | seeker |
| `/owner` | owner dashboard | owner |
| `/owner/properties` | kos list | owner |
| `/owner/properties/new` | `KosCreate`, a 4-step wizard | owner |
| `/owner/properties/:id` (+ `info`, `photos`, `rooms`, `rooms/new`, `rooms/:roomId`) | `KosManage` tabs with nested routes | owner |
| `/owner/bookings` | `BookingTable` | owner |
| `/owner/balance` (+ `withdraw`, `bank`) | `Balance` tabs with nested routes | owner |
| `/admin/*` | dashboard, users, properties, transactions, withdrawals, facilities, settings | admin |

**Nested pages over long single pages.** Owner areas use a parent layout with `<Tabs>` + `<Outlet context={...}>`, and children read the context with `useOutletContext()` (e.g. `useKos()` in `KosManage.jsx` returns `{ kos, reload }`). Follow this pattern for new multi-part areas.

`ScrollToTop` scrolls to the top on every pathname change.

## Data

```js
import { api, post, useApi } from '../api'

const { data, error, reload } = useApi('owner/withdrawals/list')    // GET on mount; data is null while loading
const { data } = useApi('properties/search', { city, page })          // re-fetches when params change
await post('owner/rooms/save', { kos_id, name })                       // throws Error(backendMessage)
const key = await uploadImage(file, 'avatar')                          // presigned upload, then:
await post('auth/avatar', { key })
```

The pattern for mutations:

```js
try { await post(...); toast('Disimpan') } catch (err) { toast(err.message, 'error') }
```

Formatters in `api.js`: `rupiah`, `shortRupiah`, `percent`, `formatDate`, `formatDateTime`, and the label maps `KOS_TYPES`, `BOOKING_STATUS`, `WITHDRAWAL_STATUS`.

## Auth

`useAuth()` returns `{ user, setUser, config, login, register, logout, openAuth, closeAuth, dialog }`.

- `user`: `undefined` while loading, `null` for guests, otherwise the user object.
- The login token lives in `localStorage` (`token`). `api()` sends it as `Authorization: Bearer ...` and removes it on a 401. `login`/`register` store it and `logout` deletes it (there is no logout request).
- `config`: from `config`, e.g. `config.platform_fee_percent`.
- `openAuth('login' | 'register', { role, from, required })` opens `AuthDialog`. Registration is 3 steps: role → account → preferences (seeker) or checklist (owner).
- Protect routes with `role(['owner'], <Page />)` in `App.jsx`. `role(null, ...)` means any signed-in user.

## Shared components

| File | Exports |
| --- | --- |
| `components/Common.jsx` | `PageTitle`, `ErrorBox`, `Empty`, `StatCard`, `BookingStatus`, `WithdrawalStatus`, `UserAvatar`, `gridCols(xs, sm, md, lg)`, `kosGrid` |
| `components/FormParts.jsx` | `FormSection` (titled form block), `MoneyField` (Rp with thousands separator, value is a digit string), `CountField` (−/+ stepper), `digits()` |
| `components/Skeletons.jsx` | `Text`, `Block`, `KosCardSkeleton`, `KosGridSkeleton`, `StatCardSkeleton`, `StatGridSkeleton`, `SkeletonRows` (table body rows), `PageSkeleton` |
| `components/KosCard.jsx` | `KosCard`, `Photo` |
| `components/Toast.jsx` | `useToast()` → `toast(message, severity = 'success')` |
| `components/PaymentDialog.jsx` | QRIS dialog with countdown and polling |
| `pages/owner/KosFields.jsx` | Kos form fields reused by the create wizard and the edit tab: `NameField`, `TypeField`, `LocationFields` (region selectors), `FacilityFields`, `DescriptionFields`, `EMPTY_KOS`, `kosToForm` |

Icons: `@mui/icons-material` components, or the Material Icons font through `<Icon>{name}</Icon>` for names stored in data (e.g. facility icons).

## UI rules

- **Theme** (`src/theme.js`): neutral greys, primary `#3c3c3c`, **no gradients**, `borderRadius: 4`, `spacing: 6` (so `p: 2` = 12px), Figtree font. TextFields default to `size="small"` and `fullWidth`. Cards default to outlined.
- **Navbar and footer** are black (`#111`). On the home page the navbar is transparent over the hero until you scroll 40px.
- **Loading:** use skeletons the same size as the real content, never spinners. Tables keep their real header and use `<SkeletonRows columns={n} />` in the body.
- **Lists:** lazy load / infinite scroll (IntersectionObserver sentinel), not pagination.
- **Forms:** friendly and guided:
  - group fields with `FormSection`,
  - add helper text and realistic placeholders ("mis. ..."),
  - put quick-pick chips where useful,
  - validate on the client with Indonesian messages (forms use `noValidate`, so the browser's English popups don't show),
  - give long edit forms a sticky save bar with dirty tracking.
- **MUI v9 API:** use `slotProps={{ input, htmlInput }}`, not the deprecated `InputProps`/`inputProps`. Use `sx` for styling. Don't create styled components for one-offs.
- Keep components in the page file unless they are reused.

## Build check

```bash
cd frontend && npm run build
```

The dev server inside Docker hot-reloads. Run a build before committing to catch import errors.
