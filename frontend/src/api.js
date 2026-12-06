import { useCallback, useEffect, useState } from 'react'

const TOKEN_KEY = 'token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (token) => (token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY))

export async function api(path, { method = 'GET', body, params } = {}) {
  let url = '/api/' + path
  if (params) {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null))
    if (qs.toString()) url += '?' + qs
  }
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = 'Bearer ' + token
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  const data = await res.json().catch(() => null)
  if (res.status === 401 && token) setToken(null)
  if (!res.ok) throw new Error(data?.error || 'Terjadi kesalahan, coba lagi')
  return data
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
  const key = JSON.stringify(params || {})

  const reload = useCallback(() => {
    setLoading(true)
    return api(path, { params: JSON.parse(key) })
      .then((d) => { setData(d); setError('') })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [path, key])

  useEffect(() => { reload() }, [reload])
  return { data, setData, loading, error, reload }
}

export const percent = (n) => new Intl.NumberFormat('id-ID').format(n || 0) + '%'
export const rupiah = (n) => 'Rp' + new Intl.NumberFormat('id-ID').format(n || 0)

// The API sends timestamps as ISO UTC ("2026-12-06T09:55:35.000Z"); they are shown in the visitor's time zone.
// Plain dates ("2026-12-06", e.g. start_date) are calendar dates and are shown as-is, without time zone shifts.
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
const DATE_FORMAT = { day: 'numeric', month: 'short', year: 'numeric' }

export const formatDate = (s) => {
  if (!s) return '-'
  if (DATE_ONLY.test(s)) return new Date(s + 'T00:00:00Z').toLocaleDateString('id-ID', { ...DATE_FORMAT, timeZone: 'UTC' })
  return new Date(s).toLocaleDateString('id-ID', DATE_FORMAT)
}

export const formatDateTime = (s) => s ? new Date(s).toLocaleString('id-ID', { ...DATE_FORMAT, hour: '2-digit', minute: '2-digit' }) : '-'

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
