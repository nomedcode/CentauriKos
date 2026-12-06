import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Stack, Typography } from '@mui/material'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import { post, rupiah } from '../api'
import { Block, Text } from './Skeletons'

const POLL_MS = 3000

function useCountdown(target) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const left = Math.max(0, Math.floor((new Date(target).getTime() - now) / 1000))
  return { left, text: `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}` }
}

function Countdown({ target }) {
  const { left, text } = useCountdown(target)
  return <Typography color={left < 120 ? 'error' : 'text.secondary'}>{left > 0 ? `Berlaku ${text}` : 'QR kedaluwarsa'}</Typography>
}

export default function PaymentDialog({ booking, open, onClose, onPaid }) {
  const [payment, setPayment] = useState(null)
  const [image, setImage] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const [paid, setPaid] = useState(false)
  const paidRef = useRef(false)

  useEffect(() => {
    if (!open) return
    setError('')
    setPaid(false)
    paidRef.current = false
    post('payments/create', { bookingId: booking.id })
      .then(async (p) => {
        setPayment(p)
        if (p.qrContent) setImage(await QRCode.toDataURL(p.qrContent, { width: 640, margin: 2 }))
      })
      .catch((e) => setError(e.message))
  }, [open, booking.id])

  const check = async () => {
    if (paidRef.current) return
    try {
      const res = await post('payments/reconcile', { bookingId: booking.id })
      if (res.payment) setPayment((p) => ({ ...p, ...res.payment, qrContent: p?.qrContent }))
      if (res.bookingStatus === 'paid') {
        paidRef.current = true
        setPaid(true)
        onPaid?.()
      } else if (res.bookingStatus !== 'awaiting_payment') {
        setError('Booking sudah tidak dapat dibayar')
      }
    } catch (e) {
      setError(e.message)
    }
  }

  useEffect(() => {
    if (!open || !payment || paid) return
    const t = setInterval(check, POLL_MS)
    return () => clearInterval(t)
  }, [open, payment, paid])

  const manualCheck = async () => {
    setChecking(true)
    await check()
    setChecking(false)
  }

  const demoPay = async () => {
    try {
      await post('payments/demo-pay', { bookingId: booking.id })
      await check()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Bayar dengan QRIS</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {paid ? (
          <Stack spacing={1} sx={{ alignItems: 'center', py: 3, textAlign: 'center' }}>
            <CheckCircleIcon color="success" sx={{ fontSize: 64 }} />
            <Typography variant="h6">Pembayaran berhasil</Typography>
            <Typography color="text.secondary">{rupiah(booking.total)}</Typography>
            {payment?.payerName && <Typography variant="body2" color="text.secondary">Dibayar oleh {payment.payerName}{payment.issuerName ? ` via ${payment.issuerName}` : ''}</Typography>}
          </Stack>
        ) : !payment ? (
          !error && (
            <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
              <Text variant="h5" width={160} />
              <Block width="100%" height={280} sx={{ maxWidth: 280 }} />
              <Text width={120} />
              <Text variant="body2" width="100%" />
              <Text variant="body2" width="70%" />
            </Stack>
          )
        ) : (
          <Stack spacing={1.5} sx={{ alignItems: 'center', textAlign: 'center' }}>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>{rupiah(payment.amount)}</Typography>
            {image ? <Box component="img" src={image} alt="QRIS" sx={{ width: '100%', maxWidth: 280, border: 1, borderColor: 'divider', borderRadius: 1 }} /> : null}
            <Countdown target={payment.expiresAt} />
            <Typography variant="body2" color="text.secondary">Pindai dengan aplikasi m-banking atau e-wallet apa pun yang mendukung QRIS. Status pembayaran akan diperbarui otomatis.</Typography>
            <Divider flexItem />
            <Stack direction="row" spacing={1}>
              {image && <Button href={image} download={`QRIS-${booking.code}.png`}>Simpan QR</Button>}
              <Button onClick={manualCheck} disabled={checking}>{checking ? 'Memeriksa...' : 'Saya sudah bayar'}</Button>
            </Stack>
            {payment.demo && (
              <>
                <Alert severity="info" sx={{ textAlign: 'left' }}>Mode demo: pembayaran ini simulasi, tidak ada uang yang ditransfer.</Alert>
                <Button variant="outlined" color="success" onClick={demoPay}>Bayar (Demo)</Button>
              </>
            )}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{paid ? 'Selesai' : 'Tutup'}</Button>
      </DialogActions>
    </Dialog>
  )
}
