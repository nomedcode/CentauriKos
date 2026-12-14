import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

const TOKEN_KEY = 'token'
const CATALOG_READS = new Set(['properties/search', 'properties/detail', 'properties/cities', 'facilities'])
// The Jakarta writer took 74 seconds to resume. Back off while allowing time for that resume.
const CATALOG_RETRY_DELAYS = [4000, 8000, 16000, 32000, 32000]

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (token) => (token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY))

function waitForRetry(delay, signal) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted()
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, delay)
    function onAbort() {
      clearTimeout(timer)
      reject(signal.reason)
    }
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

export async function api(path, { method = 'GET', body, params, signal } = {}) {
  let url = '/api/' + path
  if (params) {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null))
    if (qs.toString()) url += '?' + qs
  }
  const requestBody = body === undefined ? undefined : JSON.stringify(body)
  const canRetry = signal && method === 'GET' && CATALOG_READS.has(path)
  for (let attempt = 0; ; attempt += 1) {
    signal?.throwIfAborted()
    const headers = {}
    const token = getToken()
    if (token) headers.Authorization = 'Bearer ' + token
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    const res = await fetch(url, { method, headers, body: requestBody, signal })
    const data = await res.json().catch(() => null)
    signal?.throwIfAborted()
    if (canRetry && token !== getToken()) throw new Error('Sesi berubah. Coba lagi.')
    if (res.ok) return data
    if (res.status === 401 && token && token === getToken()) setToken(null)
    const delay = CATALOG_RETRY_DELAYS[attempt]
    if (!canRetry || !delay || res.status !== 503 || data?.code !== 'DATABASE_UNAVAILABLE') {
      throw new Error(data?.error || 'Terjadi kesalahan, coba lagi')
    }
    await waitForRetry(delay, signal)
  }
}

export const post = (path, body = {}) => api(path, { method: 'POST', body })

// Uploads an image straight to storage (S3 presigned POST, or the dev server) and returns its key.
// purpose: 'avatar' or 'kos_photo' (needs extra.kosId).
export async function uploadImage(file, purpose, extra = {}) {
  const target = await post('uploads/presign', { purpose, contentType: file.type, size: file.size, ...extra })
  const form = new FormData()
  Object.entries(target.fields).forEach(([key, value]) => form.append(key, value))
  form.append('file', file)
  const res = await fetch(target.url, { method: 'POST', body: form })
  if (!res.ok) {
    const data = await res.json().catch(() => null)
    throw new Error(data?.error || 'Gagal mengunggah foto')
  }
  return target.key
}

export function useApi(path, params) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const requestRef = useRef(null)
  const key = JSON.stringify(params || {})

  const reload = useCallback(() => {
    requestRef.current?.abort()
    const controller = new AbortController()
    requestRef.current = controller
    const { signal } = controller
    setLoading(true)
    return api(path, { params: JSON.parse(key), signal })
      .then((d) => {
        if (signal.aborted) return
        setData(d)
        setError('')
      })
      .catch((e) => { if (!signal.aborted) setError(e.message) })
      .finally(() => { if (!signal.aborted) setLoading(false) })
  }, [path, key])

  useEffect(() => {
    reload()
    return () => requestRef.current?.abort()
  }, [reload])
  return { data, setData, loading, error, reload }
}

// Filters kept in the URL query (so they survive reload and back navigation). Changing one resets ?page.
// setFilter('q', 'budi') changes one; setFilter({ sort: 'name', dir: 'asc' }) changes several at once.
export function useUrlFilters() {
  const [params, setParams] = useSearchParams()
  const filters = Object.fromEntries(params)
  delete filters.page
  const setFilter = (nameOrChanges, value) => {
    const changes = typeof nameOrChanges === 'object' ? nameOrChanges : { [nameOrChanges]: value }
    const next = { ...filters, ...changes }
    setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v !== '' && v != null)))
  }
  return [filters, setFilter]
}

// One page of a paged endpoint ({ items, total, page, pages }). The page number lives in ?page.
export function usePagedApi(path, params = {}, limit = 20) {
  const [searchParams, setSearchParams] = useSearchParams()
  const page = Math.max(1, Number.parseInt(searchParams.get('page'), 10) || 1)
  const { data, loading, error, reload } = useApi(path, { ...params, page, limit })

  const setPage = useCallback((next) => {
    setSearchParams((prev) => {
      const query = new URLSearchParams(prev)
      if (next > 1) query.set('page', next)
      else query.delete('page')
      return query
    })
  }, [setSearchParams])

  // The last item of the last page was removed (or the URL points past the end): step back.
  useEffect(() => {
    if (data && data.pages > 0 && page > data.pages) setPage(data.pages)
  }, [data, page, setPage])

  return { items: data?.items, total: data?.total ?? 0, page, pages: data?.pages ?? 0, limit, setPage, loading, error, reload }
}

// Loads a paged endpoint page by page as the user scrolls (attach sentinelRef below the list).
// Starts over from page 1 when the path or params change, or on reload().
export function useInfiniteApi(path, params = {}, limit = 12) {
  const key = JSON.stringify([path, params, limit])
  const [cursor, setCursor] = useState({ key, page: 1, version: 0 })
  const current = cursor.key === key ? cursor : { key, page: 1, version: 0 }
  const [result, setResult] = useState({ key: null, version: -1, items: [], total: 0, pages: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const sentinelRef = useRef(null)
  const fresh = result.key === key && result.version === current.version
  const hasMore = fresh && current.page < result.pages

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const { page, version } = current
    setLoading(true)
    setError('')
    api(path, { params: { ...params, page, limit }, signal })
      .then((d) => {
        if (signal.aborted) return
        setResult((prev) => ({ key, version, items: page === 1 ? d.items : [...prev.items, ...d.items], total: d.total, pages: d.pages }))
      })
      .catch((e) => { if (!signal.aborted) setError(e.message) })
      .finally(() => { if (!signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [key, current.page, current.version])

  useEffect(() => {
    const el = sentinelRef.current
    if (!el || loading || !hasMore) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setCursor({ ...current, page: current.page + 1 })
    }, { rootMargin: '600px' })
    observer.observe(el)
    return () => observer.disconnect()
  }, [loading, hasMore, key, current.page, current.version])

  const reload = () => setCursor({ key, page: 1, version: current.version + 1 })

  return {
    items: result.items,
    total: result.total,
    pages: result.pages,
    page: current.page,
    hasMore,
    loading,
    error,
    // True until the first page of the current filters has arrived.
    initialLoading: !fresh || (loading && current.page === 1),
    sentinelRef,
    reload,
  }
}

export const percent = (n) => new Intl.NumberFormat('id-ID').format(n || 0) + '%'
export const rupiah = (n) => 'Rp' + new Intl.NumberFormat('id-ID').format(n || 0)

// The API sends timestamps as ISO UTC ("2026-12-06T09:55:35.000Z"); they are shown in the visitor's time zone.
// Plain dates ("2026-12-06", e.g. start_date) are calendar dates and are shown as-is, without time zone shifts.
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
const DATE_FORMAT = { day: 'numeric', month: 'short', year: 'numeric' }

// The console (owner/admin panels) shows compact, sortable-looking dates: "2026-12-06" and "2026-12-06 16:55".
const inConsole = () => window.location.pathname.startsWith('/console')
const pad = (n) => String(n).padStart(2, '0')
const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const formatDate = (s) => {
  if (!s) return '-'
  if (DATE_ONLY.test(s)) return inConsole() ? s : new Date(s + 'T00:00:00Z').toLocaleDateString('id-ID', { ...DATE_FORMAT, timeZone: 'UTC' })
  const d = new Date(s)
  return inConsole() ? isoDate(d) : d.toLocaleDateString('id-ID', DATE_FORMAT)
}

export const formatDateTime = (s) => {
  if (!s) return '-'
  const d = new Date(s)
  return inConsole() ? `${isoDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}` : d.toLocaleString('id-ID', { ...DATE_FORMAT, hour: '2-digit', minute: '2-digit' })
}

export const KOS_TYPES = { putra: 'Putra', putri: 'Putri', campur: 'Campur' }

export const BOOKING_STATUS = {
  pending: { label: 'Menunggu Persetujuan', color: 'warning' },
  awaiting_payment: { label: 'Menunggu Pembayaran', color: 'info' },
  paid: { label: 'Lunas', color: 'success' },
  rejected: { label: 'Ditolak', color: 'error' },
  cancelled: { label: 'Dibatalkan', color: 'default' },
  expired: { label: 'Kedaluwarsa', color: 'default' },
}

export const WITHDRAWAL_STATUS = {
  requested: { label: 'Diproses', color: 'warning' },
  paid: { label: 'Ditransfer', color: 'success' },
  rejected: { label: 'Ditolak', color: 'error' },
}

export const shortRupiah = (n) => n >= 1000000 ? `Rp${(n / 1000000).toLocaleString('id-ID', { maximumFractionDigits: 1 })}jt` : `Rp${Math.round(n / 1000)}rb`
