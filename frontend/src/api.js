import { useCallback, useEffect, useState } from 'react'

export async function api(path, { method = 'GET', body, params } = {}) {
  let url = '/api/' + path
  if (params) {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null))
    if (qs.toString()) url += '?' + qs
  }
  const headers = { 'X-Requested-With': 'fetch' }
  let payload
  if (body instanceof FormData) {
    payload = body
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  const res = await fetch(url, { method, headers, body: payload, credentials: 'same-origin' })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error || 'Terjadi kesalahan, coba lagi')
  return data
}

export const post = (path, body = {}) => api(path, { method: 'POST', body })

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

export const formatDate = (s) => s ? new Date(s.replace(' ', 'T')).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'

export const formatDateTime = (s) => s ? new Date(s.replace(' ', 'T')).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'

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
