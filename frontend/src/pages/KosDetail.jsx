import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Box, Button, Chip, Container, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Icon, IconButton, MenuItem, Paper, Rating, Skeleton, Stack, TextField, Typography } from '@mui/material'
import FavoriteIcon from '@mui/icons-material/Favorite'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import StarIcon from '@mui/icons-material/Star'
import { api, formatDate, KOS_TYPES, percent, post, rupiah, useApi } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../components/Toast'
import { ErrorBox, UserAvatar } from '../components/Common'
import { Block, Text } from '../components/Skeletons'
import { Photo } from '../components/KosCard'

const today = () => new Date().toLocaleDateString('en-CA')

function BookingDialog({ room, onClose }) {
  const navigate = useNavigate()
  const [form, setForm] = useState({ startDate: today(), months: 1, note: '' })
  const [quote, setQuote] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!room) return
    api('bookings/quote', { params: { roomTypeId: room.id, months: form.months, startDate: form.startDate } }).then(setQuote).catch(() => setQuote(null))
  }, [room, form.months, form.startDate])

  const submit = async () => {
    setSaving(true)
    setError('')
    try {
      const b = await post('bookings/create', { ...form, roomTypeId: room.id })
      navigate(`/bookings/${b.id}`)
    } catch (e) {
      setError(e.message)
      setSaving(false)
    }
  }

  return (
    <Dialog open={!!room} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Ajukan Sewa — {room?.name}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField type="date" label="Tanggal mulai" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: today() } }} />
          <TextField select label="Durasi sewa" value={form.months} onChange={(e) => setForm({ ...form, months: e.target.value })}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <MenuItem key={m} value={m}>{m} bulan</MenuItem>)}
          </TextField>
          <TextField label="Catatan untuk pemilik (opsional)" multiline minRows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          {quote && (
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Stack spacing={0.75}>
                <Row label={`${rupiah(quote.priceMonthly)} × ${quote.months} bulan`} value={rupiah(quote.subtotal)} />
                <Row label={`Biaya layanan (${percent(quote.feePercent)})`} value={rupiah(quote.platformFee)} />
                <Divider />
                <Row label={<b>Total</b>} value={<b>{rupiah(quote.total)}</b>} />
                <Typography variant="caption" color="text.secondary">Sampai {formatDate(quote.endDate)}. Pembayaran dilakukan setelah pemilik menyetujui pengajuan.</Typography>
              </Stack>
            </Paper>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Batal</Button>
        <Button variant="contained" onClick={submit} disabled={saving}>Ajukan</Button>
      </DialogActions>
    </Dialog>
  )
}

export const Row = ({ label, value }) => (
  <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
    <Typography variant="body2" color="text.secondary">{label}</Typography>
    <Typography variant="body2">{value}</Typography>
  </Stack>
)

function KosDetailSkeleton() {
  return (
    <Container sx={{ py: 4 }}>
      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 360px' }, alignItems: 'start' }}>
        <Stack spacing={3} sx={{ minWidth: 0 }}>
          <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
            <Skeleton variant="rectangular" height={380} />
            <Stack direction="row" spacing={1} sx={{ p: 1, overflow: 'hidden' }}>
              {Array.from({ length: 6 }, (_, i) => <Block key={i} width={96} height={64} sx={{ flexShrink: 0 }} />)}
            </Stack>
          </Paper>
          <Box>
            <Stack direction="row" spacing={1} sx={{ mb: 1 }}><Block width={80} height={24} /><Text variant="body2" width={100} /></Stack>
            <Text variant="h4" width="55%" />
            <Text width="70%" sx={{ mt: 0.5 }} />
          </Box>
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Text variant="h6" width={100} sx={{ mb: 2 }} />
            <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)' } }}>
              {Array.from({ length: 9 }, (_, i) => <Text key={i} variant="body2" width="70%" />)}
            </Box>
          </Paper>
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Text variant="h6" width={110} sx={{ mb: 1 }} />
            <Text width="100%" /><Text width="95%" /><Text width="60%" />
          </Paper>
        </Stack>
        <Stack spacing={2}>
          <Paper variant="outlined" sx={{ p: 2.5 }}>
            <Text variant="h6" width={140} sx={{ mb: 2 }} />
            <Stack spacing={2} divider={<Divider />}>
              {[0, 1].map((i) => (
                <Box key={i}>
                  <Text width="40%" />
                  <Text variant="body2" width="30%" />
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
                    <Text width="45%" />
                    <Block width={104} height={30} />
                  </Stack>
                </Box>
              ))}
            </Stack>
          </Paper>
          <Paper variant="outlined" sx={{ p: 2.5, display: 'flex', gap: 1.5, alignItems: 'center' }}>
            <Skeleton variant="circular" width={40} height={40} />
            <Box sx={{ flex: 1 }}><Text width="50%" /><Text variant="body2" width="70%" /></Box>
          </Paper>
        </Stack>
      </Box>
    </Container>
  )
}

// The kos page brings the first REVIEW_PAGE_SIZE reviews; more load on request from reviews/list.
const REVIEW_PAGE_SIZE = 5

function Reviews({ kos }) {
  const [more, setMore] = useState([])
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const toast = useToast()
  const reviews = [...kos.reviews, ...more]
  const hasMore = reviews.length < kos.reviewCount

  const loadMore = async () => {
    setLoading(true)
    try {
      const next = await api('reviews/list', { params: { kosId: kos.id, page: page + 1, limit: REVIEW_PAGE_SIZE } })
      setMore((prev) => [...prev, ...next.items])
      setPage(page + 1)
    } catch (e) {
      toast(e.message, 'error')
    }
    setLoading(false)
  }

  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Typography variant="h6" sx={{ mb: 2 }}>Ulasan ({kos.reviewCount})</Typography>
      {reviews.length ? (
        <Stack spacing={2} divider={<Divider />}>
          {reviews.map((r) => (
            <Box key={r.id}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <UserAvatar name={r.seekerName} src={r.seekerAvatar} size={32} />
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>{r.seekerName}</Typography>
                  <Typography variant="caption" color="text.secondary">{r.roomName} · {formatDate(r.createdAt)}</Typography>
                </Box>
              </Stack>
              <Rating value={r.rating} readOnly size="small" sx={{ mt: 1 }} />
              {r.comment && <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>{r.comment}</Typography>}
            </Box>
          ))}
        </Stack>
      ) : <Typography color="text.secondary">Belum ada ulasan</Typography>}
      {hasMore && (
        <Button onClick={loadMore} disabled={loading} sx={{ mt: 2 }}>
          {loading ? 'Memuat...' : `Lihat ulasan lainnya (${kos.reviewCount - reviews.length})`}
        </Button>
      )}
    </Paper>
  )
}

export default function KosDetail() {
  const { id } = useParams()
  const { user, openAuth } = useAuth()
  const toast = useToast()
  const { data: kos, setData, loading, error } = useApi('properties/detail', { id })
  const [photo, setPhoto] = useState(0)
  const [bookRoom, setBookRoom] = useState(null)

  if (loading) return <KosDetailSkeleton />
  if (error) return <Container sx={{ py: 4 }}><ErrorBox message={error} /></Container>

  const toggleFavorite = async () => {
    if (!user) return openAuth('login')
    try {
      const res = await post('favorites/toggle', { kosId: kos.id })
      setData({ ...kos, isFavorite: res.isFavorite })
      toast(res.isFavorite ? 'Ditambahkan ke favorit' : 'Dihapus dari favorit')
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const book = (room) => {
    if (!user) return openAuth('login')
    setBookRoom(room)
  }

  return (
    <Container sx={{ py: 4 }}>
      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 360px' }, alignItems: 'start' }}>
        <Stack spacing={3} sx={{ minWidth: 0 }}>
          <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
            <Photo src={kos.photos[photo]?.path} height={380} alt={kos.name} />
            {kos.photos.length > 1 && (
              <Stack direction="row" spacing={1} sx={{ p: 1, overflowX: 'auto' }}>
                {kos.photos.map((p, i) => (
                  <Box key={p.id} component="img" src={p.path} onClick={() => setPhoto(i)} sx={{ width: 96, height: 64, objectFit: 'cover', borderRadius: 1, cursor: 'pointer', flexShrink: 0, outline: i === photo ? '2px solid' : 'none', outlineColor: 'primary.main' }} />
                ))}
              </Stack>
            )}
          </Paper>

          <Box>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
              <Chip size="small" label={`Kos ${KOS_TYPES[kos.type]}`} variant="outlined" />
              {kos.rating && <Stack direction="row" sx={{ alignItems: 'center' }}><StarIcon sx={{ fontSize: 18, color: '#f9a825' }} /><Typography variant="body2">{kos.rating} · {kos.reviewCount} ulasan</Typography></Stack>}
              {kos.status !== 'active' && <Chip size="small" color="warning" label={kos.status === 'suspended' ? 'Ditangguhkan admin' : 'Nonaktif'} />}
            </Stack>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Typography variant="h4">{kos.name}</Typography>
              {(!user || user.role === 'seeker') && (
                <IconButton onClick={toggleFavorite} aria-label="favorit">{kos.isFavorite ? <FavoriteIcon color="error" /> : <FavoriteBorderIcon />}</IconButton>
              )}
            </Stack>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color: 'text.secondary', mt: 0.5 }}>
              <PlaceOutlinedIcon fontSize="small" />
              <Typography>{[kos.address, kos.village, kos.district, kos.city, kos.province].filter(Boolean).join(', ')}{kos.postalCode ? ` ${kos.postalCode}` : ''}</Typography>
            </Stack>
          </Box>

          <Paper variant="outlined" sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>Fasilitas</Typography>
            {kos.facilities.length ? (
              <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)' } }}>
                {kos.facilities.map((f) => (
                  <Stack key={f.id} direction="row" spacing={1} sx={{ alignItems: 'center' }}><Icon color="action">{f.icon}</Icon><Typography variant="body2">{f.name}</Typography></Stack>
                ))}
              </Box>
            ) : <Typography color="text.secondary">Belum ada data fasilitas</Typography>}
          </Paper>

          {kos.description && (
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 1 }}>Deskripsi</Typography>
              <Typography sx={{ whiteSpace: 'pre-line' }} color="text.secondary">{kos.description}</Typography>
            </Paper>
          )}
          {kos.rules && (
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 1 }}>Peraturan Kos</Typography>
              <Typography sx={{ whiteSpace: 'pre-line' }} color="text.secondary">{kos.rules}</Typography>
            </Paper>
          )}

          <Reviews key={kos.id} kos={kos} />
        </Stack>

        <Stack spacing={2} sx={{ position: { md: 'sticky' }, top: { md: 72 } }}>
          <Paper variant="outlined" sx={{ p: 2.5 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>Pilihan Kamar</Typography>
            <Stack spacing={2} divider={<Divider />}>
              {kos.rooms.map((r) => (
                <Box key={r.id}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Box>
                      <Typography sx={{ fontWeight: 500 }}>{r.name}</Typography>
                      {r.size && <Typography variant="body2" color="text.secondary">Ukuran {r.size}</Typography>}
                    </Box>
                    <Chip size="small" variant="outlined" color={r.availableUnits ? 'success' : 'error'} label={r.availableUnits ? `Sisa ${r.availableUnits}` : 'Penuh'} />
                  </Stack>
                  {r.description && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{r.description}</Typography>}
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
                    <Typography sx={{ fontWeight: 700 }}>{rupiah(r.priceMonthly)}<Typography component="span" variant="body2" color="text.secondary"> / bulan</Typography></Typography>
                    {(!user || user.role === 'seeker') && <Button variant="contained" size="small" disabled={!r.availableUnits} onClick={() => book(r)}>Ajukan Sewa</Button>}
                  </Stack>
                </Box>
              ))}
              {!kos.rooms.length && <Typography color="text.secondary">Belum ada tipe kamar</Typography>}
            </Stack>
          </Paper>
          <Paper variant="outlined" sx={{ p: 2.5, display: 'flex', gap: 1.5, alignItems: 'center' }}>
            <UserAvatar name={kos.ownerName} src={kos.ownerAvatar} size={48} />
            <Box>
              <Typography sx={{ fontWeight: 500 }}>{kos.ownerName}</Typography>
              <Typography variant="body2" color="text.secondary">Pemilik sejak {formatDate(kos.ownerSince)}</Typography>
            </Box>
          </Paper>
        </Stack>
      </Box>
      <BookingDialog room={bookRoom} onClose={() => setBookRoom(null)} />
    </Container>
  )
}
