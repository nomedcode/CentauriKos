import assert from 'node:assert/strict'
import { setImmediate } from 'node:timers/promises'
import { test } from 'node:test'
import { api, setToken } from '../src/api.js'

const storage = new Map()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  },
})

const unavailable = () => Response.json(
  { code: 'DATABASE_UNAVAILABLE', error: 'Database is resuming' },
  { status: 503 },
)

async function advance(t, delay) {
  await setImmediate()
  t.mock.timers.tick(delay)
  await setImmediate()
}

test('catalog GET recovers automatically after a 74-second resume', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 0 })
  const signal = new AbortController().signal
  const item = { cover: '/uploads/properties/example.jpg' }
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/properties/search?city=Jakarta')
    assert.equal(options.signal, signal)
    return Date.now() < 74_130 ? unavailable() : Response.json({ items: [item] })
  })

  const result = api('properties/search', { params: { city: 'Jakarta' }, signal })
  assert.deepEqual(await completeRetries(t, result), { items: [item] })
  assert.equal(fetchMock.mock.callCount(), 6)
})

async function completeRetries(t, result) {
  // Prevent premature unhandled rejection on regressions while advancing the clock.
  result.catch(() => {})
  for (const delay of [4000, 8000, 16000, 32000, 32000]) await advance(t, delay)
  return result
}

test('catalog failure surfaces after a bounded number of attempts', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const fetchMock = t.mock.method(globalThis, 'fetch', unavailable)
  const result = api('properties/detail', { signal: new AbortController().signal })

  await assert.rejects(completeRetries(t, result), /Database is resuming/)
  assert.equal(fetchMock.mock.callCount(), 6)
  await advance(t, 120_000)
  assert.equal(fetchMock.mock.callCount(), 6)
})

test('aborting a catalog read during the retry delay prevents another request', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const fetchMock = t.mock.method(globalThis, 'fetch', unavailable)
  const controller = new AbortController()
  const result = api('properties/search', { signal: controller.signal })
  const rejection = assert.rejects(result, { name: 'AbortError' })

  await advance(t, 1000)
  controller.abort()
  await rejection
  await advance(t, 120_000)
  assert.equal(fetchMock.mock.callCount(), 1)
})

test('aborting an in-flight catalog read reaches the fetch', async (t) => {
  const controller = new AbortController()
  const fetchMock = t.mock.method(globalThis, 'fetch', async (_url, { signal }) => {
    assert.equal(signal, controller.signal)
    return new Promise((_, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true })
    })
  })

  const result = api('properties/detail', { signal: controller.signal })
  controller.abort()
  await assert.rejects(result, { name: 'AbortError' })
  assert.equal(fetchMock.mock.callCount(), 1)
})

test('a retry uses the current session after an account change', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  setToken('previous')
  t.after(() => setToken(null))
  const requests = []
  t.mock.method(globalThis, 'fetch', async (_url, { headers }) => {
    requests.push(headers.Authorization)
    return requests.length === 1 ? unavailable() : Response.json({ items: [] })
  })

  const result = api('properties/search', { signal: new AbortController().signal })
  await advance(t, 1000)
  setToken('current')
  await advance(t, 3000)
  assert.deepEqual(await result, { items: [] })
  assert.deepEqual(requests, ['Bearer previous', 'Bearer current'])
})

for (const status of [200, 401]) {
  test(`discards a catalog response from a previous session (status ${status})`, async (t) => {
    setToken('previous')
    t.after(() => setToken(null))
    t.mock.method(globalThis, 'fetch', async () => {
      setToken('current')
      return Response.json({}, { status })
    })

    await assert.rejects(api('properties/detail', { signal: new AbortController().signal }), /Sesi berubah/)
    assert.equal(localStorage.getItem('token'), 'current')
  })
}

test('401 still clears the current session', async (t) => {
  setToken('current')
  t.after(() => setToken(null))
  t.mock.method(globalThis, 'fetch', async () => Response.json({}, { status: 401 }))

  await assert.rejects(api('auth/me'), /Terjadi kesalahan/)
  assert.equal(localStorage.getItem('token'), null)
})

for (const [label, path, method, status, code] of [
  ['mutations', 'properties/search', 'POST', 503, 'DATABASE_UNAVAILABLE'],
  ['non-catalog reads', 'bookings/list', 'GET', 503, 'DATABASE_UNAVAILABLE'],
  ['other 503 errors', 'properties/search', 'GET', 503, undefined],
  ['generic server failures', 'properties/search', 'GET', 500, 'DATABASE_UNAVAILABLE'],
]) {
  test(`does not retry ${label}`, { timeout: 1000 }, async (t) => {
    const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json(
      { code, error: 'Request failed' },
      { status },
    ))

    await assert.rejects(api(path, { method, signal: new AbortController().signal }), /Request failed/)
    assert.equal(fetchMock.mock.callCount(), 1)
  })
}

test('a direct catalog request without a cancellation signal does not retry', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', unavailable)
  await assert.rejects(api('properties/cities'), /Database is resuming/)
  assert.equal(fetchMock.mock.callCount(), 1)
})
