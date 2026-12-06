# Frontend

React 19 + Vite + MUI v9 + React Router v7. JavaScript (JSX), no TypeScript, no state library. All UI text is Bahasa Indonesia.

## Routes

Defined in `src/App.jsx`. `Shell` picks the layout from the path:

- **Console** (`/console/...`): the owner and admin panels, rendered in `components/PanelLayout.jsx`. It reuses the public `Navbar` (same links and avatar menu; in the console its hamburger toggles the sidebar), then a collapsible sidebar and a black one-line footer that spans the full width below the sidebar. The sidebar menu sticks below the navbar while scrolling. The sidebar is 216 px wide, collapses to 56 px icons with tooltips, and remembers its state in `localStorage` (`panelSidebar`). On mobile it is a drawer behind the hamburger. Sidebar entries live in `OWNER_NAV` and `ADMIN_NAV` in the same file.
- **Public site** (everything else): rendered between the global `Navbar` and `Footer`.

| Path | Page | Access |
| --- | --- | --- |
| `/` | `Home` (hero, search bar, categories, kos rows, cities) | all |
| `/search` | `Search` (sticky filter sidebar, infinite scroll) | all |
| `/properties/:id` | `KosDetail` | all |
| `/login`, `/register?role=owner` | open the auth modal, then redirect | guests |
| `/terms`, `/privacy` | `Legal` | all |
| `/profile` | `Profile` (avatar upload, details, password) | seeker |
| `/bookings/:id` | `BookingDetail` (status stepper, payment, review) | seeker |
| `/favorites`, `/bookings` | seeker pages | seeker |
| `/console` | redirects to the user's dashboard | owner, admin |
| `/console/profile`, `/console/bookings/:id` | the same `Profile` and `BookingDetail`, inside the console | owner, admin |
| `/console/owner` | owner dashboard | owner |
| `/console/owner/properties` | kos list | owner |
| `/console/owner/properties/new` | `KosCreate`, a 4-step wizard | owner |
| `/console/owner/properties/:id` (+ `info`, `photos`, `rooms`, `rooms/new`, `rooms/:roomId`) | `KosManage` tabs with nested routes | owner |
| `/console/owner/bookings` | `BookingTable` | owner |
| `/console/owner/balance` (+ `withdraw`, `bank`) | `Balance` tabs with nested routes | owner |
| `/console/admin/*` | dashboard, users, properties, transactions, withdrawals, facilities, settings | admin |

`SharedPage` sends each user to their side of the shared pages: an owner opening `/profile` lands on `/console/profile`, and a seeker opening `/console/profile` lands on `/profile`. Old panel URLs (`/owner/...`, `/admin/...`) redirect to `/console/...`. Console pages don't wrap themselves in `Container`, because the layout supplies the padding. Form pages limit their width with `Box sx={{ maxWidth: 'md' }}`.

**Nested pages over long single pages.** Owner areas use a parent layout with `<Tabs>` + `<Outlet context={...}>`, and children read the context with `useOutletContext()` (e.g. `useKos()` in `KosManage.jsx` returns `{ kos, reload }`). Follow this pattern for new multi-part areas.

`ScrollToTop` scrolls to the top on every pathname change.

## Data

```js
import { api, post, useApi } from '../api'

const { data, error, reload } = useApi('owner/withdrawals/balance') // GET on mount; data is null while loading
const { data } = useApi('properties/cities', { limit: 8 })            // re-fetches when params change
await post('owner/rooms/save', { kosId, name })                       // throws Error(backendMessage)
const key = await uploadImage(file, 'avatar')                          // presigned upload, then:
await post('auth/avatar', { key })
```

Request and response fields are camelCase (`b.startDate`, `{ roomTypeId, months }`). Numeric fields must be sent as numbers: inputs give strings, so convert with `Number(...)` before posting (the backend rejects `"3"`).

### Lists are always paged

There can be many rows, so every list endpoint returns one page, `{ items, total, page, pages }`; see [backend.md](backend.md#pagination). Never fetch a whole table. Pick one of these hooks from `api.js`:

```js
// Console tables and grids: numbered pages, with the page number in ?page.
const [filters, setFilter] = useUrlFilters()            // filters in the URL; setFilter() resets ?page
const { items, total, page, pages, limit, setPage, loading, reload } = usePagedApi('admin/users/list', filters, 20)
<TablePaging total={total} page={page} limit={limit} onChange={setPage} />   // under a table
<PagePaging page={page} pages={pages} onChange={setPage} />                  // under a card grid

// Public and seeker card lists: infinite scroll.
const list = useInfiniteApi('favorites/list', {}, 12)   // { items, total, hasMore, loading, initialLoading, sentinelRef, reload }
<Box ref={list.sentinelRef} />                           // below the list; the next page loads when it scrolls into view
```

Console tables use `components/DataTable.jsx`:

```jsx
const sorting = useTableSort(filters, setFilter, 'createdAt')     // ?sort=&dir= in the URL; default must match the backend
<TableFilters fields={[{ key: 'name', label: 'Nama' }, { key: 'status', label: 'Status', options: [['', 'Semua'], ['paid', 'Lunas']] }]}
  values={filters} onChange={setFilter} />                        // filter bar above the table; text fields are debounced
<DataTable columns={[{ key: 'name', label: 'Nama' }, { label: '' }]} {...sorting} dimmed={loading && !!items} footer={<TablePaging ... />}>
  {items?.map((row) => <TableRow key={row.id} hover>...</TableRow>)}
  {items && !items.length && <EmptyRow columns={2} text="Tidak ada data" />}
</DataTable>
```

`DataTable` gives every console table the same look: bordered cells, compact striped rows, and a sort arrow on every column that has a `key`. `TableFilters` puts filters above the table, only for columns where searching makes sense: names, codes, room, bank, plus dropdowns for status, role and type. Sorting and filtering run on the server because the lists are paged, and each endpoint allowlists its sort and filter keys (see [backend.md](backend.md#pagination)). Small unpaged lists such as facilities sort and search in the browser (`TableSearch`).

`TablePaging` and `PagePaging` live in `components/Paging.jsx`. After a mutation, `reload()` keeps the current page. If that page has become empty, `usePagedApi` steps back to the last page. Cities can also be numerous: use `components/CityField.jsx` (an autocomplete that searches `properties/cities?q=`) instead of a select with every city.

The pattern for mutations:

```js
try { await post(...); toast('Disimpan') } catch (err) { toast(err.message, 'error') }
```

Formatters in `api.js`: `rupiah`, `shortRupiah`, `percent`, `formatDate`, `formatDateTime`, and the label maps `KOS_TYPES`, `BOOKING_STATUS`, `WITHDRAWAL_STATUS`.

In the console (`/console/...`), `formatDate` and `formatDateTime` switch to the compact `2026-12-06` / `2026-12-06 16:55` format, still in the visitor's time zone. The public site keeps `6 Des 2026`.

The API sends timestamps in UTC (`"2026-12-06T09:55:35.000Z"`). `formatDate` and `formatDateTime` show them in the visitor's time zone. Date-only values (`"2026-12-06"`, e.g. booking start/end) are calendar dates and are shown as-is, with no time-zone shift. Always format dates through these helpers, never by slicing the string. A date the visitor picks (e.g. a booking start date) is sent as their local `YYYY-MM-DD`.

## Auth

`useAuth()` returns `{ user, setUser, config, login, register, logout, openAuth, closeAuth, dialog }`.

- `user`: `undefined` while loading, `null` for guests, otherwise the user object.
- The login token lives in `localStorage` (`token`). `api()` sends it as `Authorization: Bearer ...` and removes it on a 401. `login`/`register` store it and `logout` deletes it (there is no logout request).
- `config`: from `config`, e.g. `config.platformFeePercent`.
- `openAuth('login' | 'register', { role, from, required })` opens `AuthDialog`. Registration is 3 steps: role → account → preferences (seeker) or checklist (owner).
- Protect routes with `role(['owner'], <Page />)` in `App.jsx`. `role(null, ...)` means any signed-in user.

## Shared components

| File | Exports |
| --- | --- |
| `components/Common.jsx` | `PageTitle`, `ErrorBox`, `Empty`, `StatCard`, `BookingStatus`, `WithdrawalStatus`, `UserAvatar`, `gridCols(xs, sm, md, lg)`, `kosGrid` |
| `components/FormParts.jsx` | `FormSection` (titled form block), `MoneyField` (Rp with thousands separator, value is a digit string), `CountField` (−/+ stepper), `digits()` |
| `components/Skeletons.jsx` | `Text`, `Block`, `KosCardSkeleton`, `KosGridSkeleton`, `StatCardSkeleton`, `StatGridSkeleton`, `SkeletonRows` (table body rows), `PageSkeleton` |
| `components/KosCard.jsx` | `KosCard`, `Photo` |
| `components/PanelLayout.jsx` | `PanelLayout` (console layout), `OWNER_NAV`, `ADMIN_NAV`, `panelFor(role)` |
| `components/Paging.jsx` | `TablePaging`, `PagePaging` |
| `components/CityField.jsx` | city autocomplete backed by `properties/cities?q=` |
| `components/Toast.jsx` | `useToast()` → `toast(message, severity = 'success')` |
| `components/PaymentDialog.jsx` | QRIS dialog with countdown and polling |
| `pages/owner/KosFields.jsx` | Kos form fields reused by the create wizard and the edit tab: `NameField`, `TypeField`, `LocationFields` (region selectors), `FacilityFields`, `DescriptionFields`, `EMPTY_KOS`, `kosToForm` |

Icons: `@mui/icons-material` components, or the Material Icons font through `<Icon>{name}</Icon>` for names stored in data (e.g. facility icons).

## UI rules

- **Theme** (`src/theme.js`): neutral greys, primary `#3c3c3c`, **no gradients**, `borderRadius: 4`, `spacing: 6` (so `p: 2` = 12px), Figtree font. TextFields default to `size="small"` and `fullWidth`. Cards default to outlined.
- **Navbar, footer and console footer** are black (`#111`). On the home page the navbar is transparent over the hero until you scroll 40px. The console sidebar is white, with dense items (36 px high, small margins); the active item is grey with bold text.
- **Loading:** use skeletons the same size as the real content, never spinners. Tables keep their real header and use `<SkeletonRows columns={n} />` in the body.
- **Lists:** always paged (see [Lists are always paged](#lists-are-always-paged)). Console tables and grids use numbered pages. Public and seeker card lists use infinite scroll, and reviews use a "Lihat ulasan lainnya" button.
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
