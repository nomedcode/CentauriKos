import { useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { Alert, Box, Button, Container, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Link, Paper, Rating, Stack, Step, StepLabel, Stepper, TextField, Typography } from '@mui/material'
import { formatDate, formatDateTime, percent, post, rupiah, useApi } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../components/Toast'
import { BookingStatus, ErrorBox } from '../components/Common'
import { Block, Text } from '../components/Skeletons'
import PaymentDialog from '../components/PaymentDialog'
import { Row } from './KosDetail'

const STEPS = ['Diajukan', 'Disetujui pemilik', 'Dibayar']
const stepIndex = { pending: 1, awaiting_payment: 2, paid: 3 }

function ReviewForm({ booking, onDone }) {
  const toast = useToast()
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const submit = async () => {
    try {
      await post('reviews/create.php', { booking_id: booking.id, rating, comment })
      toast('Terima kasih atas ulasannya')
      onDone()
    } catch (e) {
      toast(e.message, 'error')
    }
  }
  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>Beri Ulasan</Typography>
      <Rating value={rating} onChange={(_, v) => setRating(v || 1)} size="large" />
      <TextField multiline minRows={3} label="Ceritakan pengalamanmu" value={comment} onChange={(e) => setComment(e.target.value)} sx={{ my: 2 }} />
      <Button variant="contained" onClick={submit}>Kirim Ulasan</Button>
    </Paper>
  )
}

function BookingDetailSkeleton() {
  const card = (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Text variant="h6" width={140} sx={{ mb: 2 }} />
      <Stack spacing={1}>{Array.from({ length: 5 }, (_, i) => <Text key={i} variant="body2" width="100%" />)}</Stack>
    </Paper>
  )
  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Box>
          <Text variant="caption" width={220} />
          <Text variant="h5" width="50%" />
        </Box>
        <Block height={84} />
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>{card}{card}</Box>
      </Stack>
    </Container>
  )
}

export default function BookingDetail() {
  const { id } = useParams()
  const { user, config } = useAuth()
  const toast = useToast()
  const { data: b, loading, error, reload } = useApi('bookings/detail.php', { id })
  const [paying, setPaying] = useState(false)
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')

  if (loading && !b) return <BookingDetailSkeleton />
  if (error) return <Container sx={{ py: 4 }}><ErrorBox message={error} /></Container>

  const action = async (path, body = {}, message) => {
    try {
      await post(path, { id: b.id, ...body })
      toast(message)
      setRejecting(false)
      reload()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const isSeeker = user.role === 'seeker'
  const isOwner = user.role === 'owner'
  const failed = ['rejected', 'cancelled', 'expired'].includes(b.status)

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
          <Box>
            <Typography variant="caption" color="text.secondary">{b.code} · diajukan {formatDateTime(b.created_at)}</Typography>
            <Typography variant="h5"><Link component={RouterLink} to={`/properties/${b.kos_id}`} color="inherit" underline="hover">{b.kos_name}</Link></Typography>
          </Box>
          <BookingStatus status={b.status} />
        </Stack>

        <Paper variant="outlined" sx={{ p: 3 }}>
          {failed ? (
            <Alert severity={b.status === 'rejected' ? 'error' : 'info'}>
              {b.status === 'rejected' && <>Pengajuan ditolak pemilik. Alasan: {b.reject_reason}</>}
              {b.status === 'cancelled' && 'Booking dibatalkan.'}
              {b.status === 'expired' && 'Batas waktu pembayaran telah habis.'}
            </Alert>
          ) : (
            <Stepper activeStep={stepIndex[b.status]} alternativeLabel>
              {STEPS.map((s) => <Step key={s}><StepLabel>{s}</StepLabel></Step>)}
            </Stepper>
          )}
          {b.status === 'awaiting_payment' && (
            <Alert severity="info" sx={{ mt: 2 }}>
              {isSeeker ? 'Pengajuan disetujui. ' : 'Menunggu pembayaran pencari. '}Bayar sebelum <b>{formatDateTime(b.payment_due_at)}</b>.
            </Alert>
          )}
          {b.status === 'pending' && isSeeker && <Alert severity="warning" sx={{ mt: 2 }}>Menunggu persetujuan pemilik kos.</Alert>}
        </Paper>

        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>Detail Sewa</Typography>
            <Stack spacing={1}>
              <Row label="Tipe kamar" value={b.room_name} />
              <Row label="Mulai" value={formatDate(b.start_date)} />
              <Row label="Selesai" value={formatDate(b.end_date)} />
              <Row label="Durasi" value={`${b.months} bulan`} />
              {isSeeker ? (
                <>
                  <Row label="Pemilik" value={b.owner_name} />
                  {b.status === 'paid' && b.owner_phone && <Row label="Kontak pemilik" value={b.owner_phone} />}
                </>
              ) : (
                <>
                  <Row label="Penyewa" value={b.seeker_name} />
                  <Row label="Kontak" value={b.seeker_phone || b.seeker_email} />
                </>
              )}
            </Stack>
            {b.note && <><Divider sx={{ my: 2 }} /><Typography variant="body2" color="text.secondary">Catatan: {b.note}</Typography></>}
          </Paper>

          <Paper variant="outlined" sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>Rincian Biaya</Typography>
            <Stack spacing={1}>
              <Row label={`${rupiah(b.price_monthly)} × ${b.months} bulan`} value={rupiah(b.subtotal)} />
              {isOwner ? (
                <>
                  <Divider />
                  <Row label={<b>Diterima pemilik</b>} value={<b>{rupiah(b.subtotal)}</b>} />
                </>
              ) : (
                <>
                  <Row label={`Biaya layanan (${percent(b.fee_percent)})`} value={rupiah(b.platform_fee)} />
                  <Divider />
                  <Row label={<b>Total</b>} value={<b>{rupiah(b.total)}</b>} />
                </>
              )}
              {b.status === 'paid' && b.payment && (
                <Typography variant="caption" color="text.secondary">
                  Dibayar {formatDateTime(b.paid_at)}{b.payment.issuer_name ? ` via ${b.payment.issuer_name}` : ''}
                </Typography>
              )}
            </Stack>
          </Paper>
        </Box>

        {isSeeker && ['pending', 'awaiting_payment'].includes(b.status) && (
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
            <Button color="error" onClick={() => window.confirm('Batalkan booking ini?') && action('bookings/cancel.php', {}, 'Booking dibatalkan')}>Batalkan</Button>
            {b.status === 'awaiting_payment' && (
              <Button variant="contained" onClick={() => setPaying(true)} disabled={!config.payments_enabled}>Bayar {rupiah(b.total)}</Button>
            )}
          </Stack>
        )}

        {isOwner && b.status === 'pending' && (
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
            <Button color="error" onClick={() => setRejecting(true)}>Tolak</Button>
            <Button variant="contained" onClick={() => action('bookings/approve.php', {}, 'Pengajuan disetujui')}>Setujui</Button>
          </Stack>
        )}

        {b.review ? (
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Typography variant="h6">Ulasan</Typography>
            <Rating value={b.review.rating} readOnly />
            {b.review.comment && <Typography color="text.secondary">{b.review.comment}</Typography>}
          </Paper>
        ) : isSeeker && b.status === 'paid' && <ReviewForm booking={b} onDone={reload} />}
      </Stack>

      {isSeeker && paying && (
        <PaymentDialog booking={b} open onClose={() => { setPaying(false); reload() }} onPaid={reload} />
      )}

      <Dialog open={rejecting} onClose={() => setRejecting(false)} fullWidth maxWidth="xs">
        <DialogTitle>Tolak Pengajuan</DialogTitle>
        <DialogContent>
          <TextField autoFocus multiline minRows={2} label="Alasan penolakan" value={reason} onChange={(e) => setReason(e.target.value)} sx={{ mt: 1 }} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejecting(false)}>Batal</Button>
          <Button color="error" variant="contained" onClick={() => action('bookings/reject.php', { reason }, 'Pengajuan ditolak')}>Tolak</Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}
