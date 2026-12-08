// Usage: start Chrome with --headless=new --hide-scrollbars --remote-debugging-port=9340, then
// set -a && . ./.env && set +a && node docs/screenshots/capture.mjs 9340 docs/screenshots
import { writeFileSync } from 'node:fs'
const [,, port, outDir] = process.argv
const BASE = 'http://localhost:5173'
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json()
const ws = new WebSocket(t.webSocketDebuggerUrl)
await new Promise(r => ws.onopen = r)
let id = 0; const pending = {}
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (pending[d.id]) { pending[d.id](d.result); delete pending[d.id] } }
const send = (method, params = {}) => new Promise(r => { pending[++id] = r; ws.send(JSON.stringify({ id, method, params })) })
const js = async (e) => (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }))?.result?.value
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false })
const go = async (path, wait = 3000) => { await send('Page.navigate', { url: BASE + path }); await sleep(wait); await js('document.fonts.ready.then(() => 1)') }
const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${outDir}/${name}.png`, Buffer.from(r.data, 'base64')); console.log('saved', name) }
const logout = () => js(`localStorage.removeItem('token')`)
const login = (email, password) => js(`fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: ${JSON.stringify(JSON.stringify({ email, password }))} })
  .then(r => r.json()).then(d => { if (d.token) localStorage.setItem('token', d.token); return d.token ? 'ok' : d.error })`)
const as = async (email, password = 'password123') => { await go('/', 1500); await logout(); if (email) console.log('login', email, await login(email, password)) }
const pick = (label, text) => js(`(async () => { const el = [...document.querySelectorAll('label')].find(l => l.textContent.replace('*','').trim() === ${JSON.stringify(label)})?.parentElement.querySelector('input'); el.focus(); el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(text)}); el.dispatchEvent(new Event('input', { bubbles: true })); for (let i = 0; i < 30; i++) { const o = [...document.querySelectorAll('li[role=option]')].find(o => o.textContent === ${JSON.stringify(text)}); if (o) { o.click(); return 'ok' } await new Promise(r => setTimeout(r, 100)) } return 'missing' })()`)

await as(null)
await go('/'); await shot('home')
await go('/search'); await shot('search')
await go('/properties/13'); await shot('kos-detail')
await go('/login', 2000); await shot('login')
await go('/', 1500); await go('/register', 2000); await shot('register')

await as('pencari@kost.local')
await go('/bookings'); await shot('seeker-bookings')
await go('/bookings/98'); await shot('booking-detail')
await go('/favorites'); await shot('seeker-favorites')

await as('pemilik@kost.local')
await go('/console/owner'); await shot('owner-dashboard')
await go('/console/owner/properties'); await shot('owner-kos-list')
await go('/console/owner/properties/13'); await shot('owner-kos-overview')
await go('/console/owner/properties/13/info'); await shot('owner-kos-info')
await go('/console/owner/properties/13/photos'); await shot('owner-kos-photos')
await go('/console/owner/properties/13/rooms'); await shot('owner-kos-rooms')
await go('/console/owner/properties/13/rooms/new', 2000); await js(`[...document.querySelectorAll('.MuiChip-root')].find(c => c.innerText === 'Deluxe')?.click()`); await sleep(300); await shot('owner-room-form')
await go('/console/owner/properties/new', 2000)
await js(`(() => { const el = document.querySelector('input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, 'Kos Melati Tebet'); el.dispatchEvent(new Event('input', { bubbles: true })) })()`)
await js(`[...document.querySelectorAll('button')].find(b => b.innerText.includes('Campur'))?.click()`); await sleep(200)
await js(`[...document.querySelectorAll('button')].find(b => b.innerText.trim() === 'Lanjut')?.click()`); await sleep(1000)
for (const [l, v] of [['Provinsi', 'Daerah Khusus Ibukota Jakarta'], ['Kota / kabupaten', 'Jakarta Selatan'], ['Kecamatan', 'Tebet'], ['Kelurahan / desa', 'Tebet Barat']]) console.log('pick', l, await pick(l, v))
await js(`document.activeElement.blur()`); await sleep(400); await shot('owner-create-location')
await go('/console/owner/bookings'); await shot('owner-bookings')
await go('/console/owner/balance'); await shot('owner-balance')
await go('/console/owner/balance/withdraw'); await shot('owner-withdraw')

await as(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD)
await go('/console/admin'); await shot('admin-dashboard')
await go('/console/admin/users'); await shot('admin-users')
await go('/console/admin/properties'); await shot('admin-properties')
await go('/console/admin/transactions'); await shot('admin-transactions')
await go('/console/admin/withdrawals'); await shot('admin-withdrawals')
await go('/console/admin/settings'); await shot('admin-settings')
await logout()
ws.close()
