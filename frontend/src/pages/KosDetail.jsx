import { useEffect, useState } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { Alert, Box, Breadcrumbs, Button, ButtonBase, Chip, Container, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Icon, MenuItem, Paper, Rating, Skeleton, Stack, TextField, Typography } from '@mui/material'
import FavoriteIcon from '@mui/icons-material/Favorite'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import StarIcon from '@mui/icons-material/Star'
import { api, formatDate, KOS_TYPES, percent, post, rupiah, useApi } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../components/Toast'
import { ErrorBox, UserAvatar } from '../components/Common'
import { Block, Text } from '../components/Skeletons'
import Gallery from '../components/Gallery'
import Reveal from '../components/Reveal'

const today = () => new Date().toLocaleDateString('en-CA')

function BookingDialog({ room, onClose }) {
  const navigate = useNavigate()
  const [form, setForm] = useState({ start_date: today(), months: 1, note: '' })
  const [quote, setQuote] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!room) return
    api('bookings/quote.php', { params: { room_type_id: room.id, months: form.months, start_date: form.start_date } }).then(setQuote).catch(() => setQuote(null))
  }, [room, form.months, form.start_date])

  const submit = async () => {
    setSaving(true)
    setError('')
    try {
      const b = await post('bookings/create.php', { ...form, room_type_id: room.id })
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
          <TextField type="date" label="Tanggal mulai" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: today() } }} />
          <TextField select label="Durasi sewa" value={form.months} onChange={(e) => setForm({ ...form, months: e.target.value })}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <MenuItem key={m} value={m}>{m} bulan</MenuItem>)}
          </TextField>
          <TextField label="Catatan untuk pemilik (opsional)" multiline minRows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          {quote && (
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Stack spacing={0.75}>
                <Row label={`${rupiah(quote.price_monthly)} × ${quote.months} bulan`} value={rupiah(quote.subtotal)} />
                <Row label={`Biaya layanan (${percent(quote.fee_percent)})`} value={rupiah(quote.platform_fee)} />
                <Divider />
                <Row label={<b>Total</b>} value={<b>{rupiah(quote.total)}</b>} />
                <Typography variant="caption" color="text.secondary">Sampai {formatDate(quote.end_date)}. Pembayaran dilakukan setelah pemilik menyetujui pengajuan.</Typography>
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

const GOLD = '#d4a24c'
const SOFT_SHADOW = '0 1px 2px rgba(28,37,65,0.04), 0 8px 24px rgba(28,37,65,0.06)'
const card = { p: { xs: 2.5, md: 3.5 }, borderRadius: 5, bgcolor: 'background.paper', boxShadow: SOFT_SHADOW }

function SectionTitle({ icon, children }) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', mb: 2.5 }}>
      {icon && <Icon sx={{ color: 'secondary.dark' }}>{icon}</Icon>}
      <Typography sx={{ fontWeight: 700, fontSize: 20, letterSpacing: '-0.01em' }}>{children}</Typography>
    </Stack>
  )
}

function Highlights({ kos }) {
  const prices = kos.rooms.map((r) => r.price_monthly).filter(Boolean)
  const units = kos.rooms.reduce((s, r) => s + (r.available_units || 0), 0)
  const items = [
    { icon: kos.type === 'putra' ? 'man' : kos.type === 'putri' ? 'woman' : 'groups', label: 'Tipe', value: `Kos ${KOS_TYPES[kos.type]}` },
    { icon: 'payments', label: 'Mulai dari', value: prices.length ? `${rupiah(Math.min(...prices))}/bln` : '-' },
    { icon: 'meeting_room', label: 'Kamar tersedia', value: units ? `${units} kamar` : 'Penuh' },
    { icon: 'star', label: 'Rating', value: kos.rating ? `${kos.rating} (${kos.review_count})` : 'Belum ada' },
  ]
  return (
    <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' } }}>
      {items.map((it, i) => (
        <Box key={it.label} sx={{ ...card, p: 2, display: 'flex', gap: 1.5, alignItems: 'center', animation: `fadeUp .6s cubic-bezier(.2,.7,.2,1) ${i * 80}ms both`, transition: 'all .25s', '&:hover': { transform: 'translateY(-3px)', boxShadow: '0 14px 30px rgba(28,37,65,0.12)' } }}>
          <Box sx={{ width: 42, height: 42, borderRadius: 3, flexShrink: 0, display: 'grid', placeItems: 'center', bgcolor: 'rgba(212,162,76,0.14)', color: 'secondary.dark' }}><Icon>{it.icon}</Icon></Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{it.label}</Typography>
            <Typography sx={{ fontWeight: 700, fontSize: 15 }} noWrap>{it.value}</Typography>
          </Box>
        </Box>
      ))}
    </Box>
  )
}

function Expandable({ text, lines = 4 }) {
  const [open, setOpen] = useState(false)
  const long = text.length > 280
  const clamp = !open && long ? { display: '-webkit-box', WebkitLineClamp: lines, WebkitBoxOrient: 'vertical', overflow: 'hidden' } : {}
  return (
    <>
      <Typography color="text.secondary" sx={{ whiteSpace: 'pre-line', lineHeight: 1.75, ...clamp }}>{text}</Typography>
      {long && (
        <Button onClick={() => setOpen(!open)} size="small" color="inherit" endIcon={<Icon sx={{ transition: 'transform .2s', transform: open ? 'rotate(180deg)' : 'none' }}>expand_more</Icon>} sx={{ mt: 1, fontWeight: 700 }}>
          {open ? 'Tutup' : 'Baca selengkapnya'}
        </Button>
      )}
    </>
  )
}

function Reviews({ kos }) {
  const [all, setAll] = useState(false)
  const counts = [5, 4, 3, 2, 1].map((s) => [s, kos.reviews.filter((r) => Math.round(r.rating) === s).length])
  const max = Math.max(1, ...counts.map(([, c]) => c))
  const list = all ? kos.reviews : kos.reviews.slice(0, 4)

  return (
    <Reveal sx={card}>
      <SectionTitle icon="reviews">Ulasan penyewa</SectionTitle>
      {!kos.reviews.length ? (
        <Stack sx={{ alignItems: 'center', py: 3, color: 'text.secondary' }}>
          <Icon sx={{ fontSize: 40, color: 'grey.400', mb: 1 }}>rate_review</Icon>
          <Typography>Belum ada ulasan untuk kos ini</Typography>
        </Stack>
      ) : (
        <>
          <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', sm: '180px 1fr' }, alignItems: 'center', p: 2.5, mb: 3, borderRadius: 4, bgcolor: 'rgba(var(--mui-palette-primary-mainChannel) / 0.035)' }}>
            <Box sx={{ textAlign: 'center' }}>
              <Typography sx={{ fontSize: 52, fontWeight: 800, lineHeight: 1, color: 'primary.main' }}>{Number(kos.rating).toLocaleString('id-ID')}</Typography>
              <Rating value={Number(kos.rating)} precision={0.1} readOnly size="small" sx={{ my: 0.5, color: GOLD }} />
              <Typography variant="body2" color="text.secondary">{kos.review_count} ulasan</Typography>
            </Box>
            <Stack spacing={0.75}>
              {counts.map(([s, c]) => (
                <Stack key={s} direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                  <Typography variant="body2" sx={{ width: 12, fontWeight: 600 }}>{s}</Typography>
                  <StarIcon sx={{ fontSize: 14, color: GOLD }} />
                  <Box sx={{ flex: 1, height: 8, borderRadius: 99, bgcolor: 'rgba(var(--mui-palette-primary-mainChannel) / 0.08)', overflow: 'hidden' }}>
                    <Box sx={{ height: '100%', width: `${(c / max) * 100}%`, borderRadius: 99, bgcolor: GOLD }} />
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ width: 20, textAlign: 'right' }}>{c}</Typography>
                </Stack>
              ))}
            </Stack>
          </Box>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
            {list.map((r) => (
              <Box key={r.id} sx={{ p: 2.25, borderRadius: 4, border: 1, borderColor: 'divider', transition: 'all .25s', '&:hover': { boxShadow: '0 10px 26px rgba(28,37,65,0.08)', borderColor: 'transparent' } }}>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                  <UserAvatar name={r.seeker_name} src={r.seeker_avatar} size={40} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700 }} noWrap>{r.seeker_name}</Typography>
                    <Typography variant="caption" color="text.secondary">{r.room_name} · {formatDate(r.created_at)}</Typography>
                  </Box>
                  <Chip size="small" icon={<StarIcon sx={{ fontSize: '14px !important', color: `${GOLD} !important` }} />} label={r.rating} sx={{ fontWeight: 700, bgcolor: 'rgba(212,162,76,0.12)' }} />
                </Stack>
                {r.comment && <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, whiteSpace: 'pre-line', lineHeight: 1.65 }}>“{r.comment}”</Typography>}
              </Box>
            ))}
          </Box>
          {kos.reviews.length > 4 && (
            <Button onClick={() => setAll(!all)} variant="outlined" color="inherit" sx={{ mt: 2.5, borderRadius: 999, px: 3, fontWeight: 600 }}>
              {all ? 'Tampilkan lebih sedikit' : `Tampilkan semua ${kos.reviews.length} ulasan`}
            </Button>
          )}
        </>
      )}
    </Reveal>
  )
}

const STEPS = [['touch_app', 'Pilih kamar & ajukan'], ['how_to_reg', 'Pemilik menyetujui'], ['qr_code_2', 'Bayar via QRIS']]

function BookingPanel({ kos, canBook, selected, setSelected, onBook }) {
  const room = kos.rooms.find((r) => r.id === selected)
  return (
    <Box sx={{ ...card, p: { xs: 2.5, md: 3 }, boxShadow: '0 20px 50px rgba(28,37,65,0.14)' }}>
      <Typography sx={{ fontWeight: 700, fontSize: 18, mb: 0.25 }}>Pilih tipe kamar</Typography>
      <Typography variant="body2" color="text.secondary">Klik salah satu untuk melihat harga</Typography>
      <Stack spacing={1.25} sx={{ mt: 2 }}>
        {kos.rooms.map((r) => {
          const active = r.id === selected
          const full = !r.available_units
          return (
            <ButtonBase key={r.id} disabled={full} onClick={() => setSelected(r.id)} sx={{
              display: 'block', textAlign: 'left', p: 1.75, borderRadius: 3.5, border: 2, transition: 'all .2s',
              borderColor: active ? 'primary.main' : 'divider', bgcolor: active ? 'rgba(var(--mui-palette-primary-mainChannel) / 0.04)' : 'transparent', opacity: full ? 0.5 : 1,
              '&:hover': { borderColor: active ? 'primary.main' : 'grey.400' },
            }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
                  <Box sx={{ width: 18, height: 18, borderRadius: '50%', border: 2, borderColor: active ? 'primary.main' : 'grey.400', display: 'grid', placeItems: 'center', flexShrink: 0, transition: 'all .2s' }}>
                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main', transform: active ? 'scale(1)' : 'scale(0)', transition: 'transform .2s' }} />
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700 }} noWrap>{r.name}</Typography>
                    <Typography variant="caption" sx={{ color: full ? 'error.main' : r.available_units <= 3 ? 'secondary.dark' : 'text.secondary', fontWeight: 600 }}>
                      {r.size ? `${r.size} · ` : ''}{full ? 'Penuh' : `Sisa ${r.available_units} kamar`}
                    </Typography>
                  </Box>
                </Stack>
                <Typography sx={{ fontWeight: 800, color: 'primary.main', flexShrink: 0 }}>{rupiah(r.price_monthly)}</Typography>
              </Stack>
              {active && r.description && <Typography variant="body2" color="text.secondary" sx={{ mt: 1, pl: 3.75, animation: 'fadeUp .3s ease' }}>{r.description}</Typography>}
            </ButtonBase>
          )
        })}
        {!kos.rooms.length && <Typography color="text.secondary">Belum ada tipe kamar</Typography>}
      </Stack>
      {room && (
        <Box sx={{ mt: 2.5, pt: 2.5, borderTop: 1, borderColor: 'divider' }}>
          <Typography>
            <Typography component="span" sx={{ fontSize: 26, fontWeight: 800, color: 'primary.main', letterSpacing: '-0.02em' }}>{rupiah(room.price_monthly)}</Typography>
            <Typography component="span" color="text.secondary"> / bulan</Typography>
          </Typography>
          {canBook && (
            <Button fullWidth variant="contained" color="secondary" size="large" onClick={() => onBook(room)} endIcon={<Icon>arrow_forward</Icon>} sx={{ mt: 2, py: 1.5, borderRadius: 3.5, fontWeight: 700, fontSize: 16, transition: 'all .2s', '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 12px 28px rgba(212,162,76,0.4)' } }}>
              Ajukan Sewa
            </Button>
          )}
          <Stack direction="row" sx={{ mt: 2.5, justifyContent: 'space-between', position: 'relative' }}>
            <Box sx={{ position: 'absolute', top: 15, left: '16%', right: '16%', borderTop: '1px dashed', borderColor: 'divider' }} />
            {STEPS.map(([icon, label], i) => (
              <Stack key={label} sx={{ alignItems: 'center', width: '33%', position: 'relative', textAlign: 'center' }}>
                <Box sx={{ width: 30, height: 30, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: i === 0 ? 'primary.main' : 'background.paper', color: i === 0 ? 'primary.contrastText' : 'text.secondary', border: 1, borderColor: i === 0 ? 'primary.main' : 'divider' }}>
                  <Icon sx={{ fontSize: 16 }}>{icon}</Icon>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 0.75, lineHeight: 1.3 }}>{label}</Typography>
              </Stack>
            ))}
          </Stack>
          <Stack direction="row" spacing={0.75} sx={{ mt: 2, alignItems: 'center', justifyContent: 'center', color: 'text.secondary' }}>
            <Icon sx={{ fontSize: 16, color: 'success.main' }}>verified_user</Icon>
            <Typography variant="caption">Belum ada tagihan sampai pemilik menyetujui</Typography>
          </Stack>
        </Box>
      )}
    </Box>
  )
}

export default function KosDetail() {
  const { id } = useParams()
  const { user, openAuth } = useAuth()
  const toast = useToast()
  const { data: kos, setData, loading, error } = useApi('properties/detail.php', { id })
  const [bookRoom, setBookRoom] = useState(null)
  const [selected, setSelected] = useState(null)
  const [bump, setBump] = useState(0)

  useEffect(() => {
    if (kos && selected === null) setSelected((kos.rooms.find((r) => r.available_units) || kos.rooms[0])?.id ?? null)
  }, [kos, selected])

  if (loading) return <KosDetailSkeleton />
  if (error) return <Container sx={{ py: 4 }}><ErrorBox message={error} /></Container>

  const canBook = !user || user.role === 'seeker'
  const room = kos.rooms.find((r) => r.id === selected)

  const toggleFavorite = async () => {
    if (!user) return openAuth('login')
    try {
      const res = await post('favorites/toggle.php', { kos_id: kos.id })
      setData({ ...kos, is_favorite: res.is_favorite })
      setBump((n) => n + 1)
      toast(res.is_favorite ? 'Ditambahkan ke favorit' : 'Dihapus dari favorit')
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: kos.name, url })
      else {
        await navigator.clipboard.writeText(url)
        toast('Link disalin ke clipboard')
      }
    } catch {
      // user cancelled the share sheet
    }
  }

  const book = (r) => {
    if (!user) return openAuth('login')
    setBookRoom(r)
  }

  const rules = (kos.rules || '').split('\n').map((s) => s.trim()).filter(Boolean)
  const actionBtn = { bgcolor: 'background.paper', boxShadow: SOFT_SHADOW, borderRadius: 999, px: 2, fontWeight: 600, transition: 'all .2s', '&:hover': { bgcolor: 'background.paper', transform: 'translateY(-1px)', boxShadow: '0 10px 24px rgba(28,37,65,0.12)' } }

  return (
    <Box sx={{ bgcolor: 'background.default', pb: { xs: 12, md: 8 } }}>
      <Container maxWidth="lg" sx={{ pt: { xs: 2, md: 3 } }}>
        <Breadcrumbs separator="›" sx={{ mb: 2, fontSize: 14, '& a': { color: 'text.secondary', textDecoration: 'none', '&:hover': { color: 'primary.main' } } }}>
          <RouterLink to="/">Beranda</RouterLink>
          {kos.city && <RouterLink to={`/search?city=${encodeURIComponent(kos.city)}`}>{kos.city}</RouterLink>}
          <Typography sx={{ fontSize: 14, color: 'text.primary', fontWeight: 600 }} noWrap>{kos.name}</Typography>
        </Breadcrumbs>

        <Stack direction={{ xs: 'column', md: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { md: 'flex-end' }, gap: 2, mb: 3, animation: 'fadeUp .6s cubic-bezier(.2,.7,.2,1) both' }}>
          <Box sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1, flexWrap: 'wrap', rowGap: 1 }}>
              <Chip size="small" label={`Kos ${KOS_TYPES[kos.type]}`} sx={{ fontWeight: 700, bgcolor: 'primary.main', color: 'primary.contrastText' }} />
              {kos.rating && (
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                  <StarIcon sx={{ fontSize: 18, color: GOLD }} />
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{kos.rating}</Typography>
                  <Typography variant="body2" color="text.secondary">· {kos.review_count} ulasan</Typography>
                </Stack>
              )}
              {kos.status !== 'active' && <Chip size="small" color="warning" label={kos.status === 'suspended' ? 'Ditangguhkan admin' : 'Nonaktif'} />}
            </Stack>
            <Typography component="h1" sx={{ fontSize: { xs: 26, md: 36 }, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.15 }}>{kos.name}</Typography>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'flex-start', color: 'text.secondary', mt: 1 }}>
              <PlaceOutlinedIcon fontSize="small" sx={{ mt: 0.25 }} />
              <Typography>{[kos.address, kos.village, kos.district, kos.city, kos.province].filter(Boolean).join(', ')}{kos.postal_code ? ` ${kos.postal_code}` : ''}</Typography>
            </Stack>
          </Box>
          <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
            <Button onClick={share} color="inherit" startIcon={<Icon>ios_share</Icon>} sx={actionBtn}>Bagikan</Button>
            {canBook && (
              <Button onClick={toggleFavorite} color="inherit" sx={actionBtn}
                startIcon={<Box key={bump} sx={{ display: 'flex', animation: bump ? 'pop .45s ease' : 'none' }}>{kos.is_favorite ? <FavoriteIcon sx={{ color: '#e53935' }} /> : <FavoriteBorderIcon />}</Box>}>
                {kos.is_favorite ? 'Tersimpan' : 'Simpan'}
              </Button>
            )}
          </Stack>
        </Stack>

        <Box sx={{ animation: 'fadeUp .7s cubic-bezier(.2,.7,.2,1) 120ms both' }}>
          <Gallery photos={kos.photos} alt={kos.name} />
        </Box>

        <Box sx={{ display: 'grid', gap: 3, mt: 4, gridTemplateColumns: { xs: '1fr', md: '1fr 380px' }, alignItems: 'start' }}>
          <Stack spacing={3} sx={{ minWidth: 0 }}>
            <Highlights kos={kos} />

            <Reveal sx={card}>
              <SectionTitle icon="checklist">Fasilitas</SectionTitle>
              {kos.facilities.length ? (
                <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)' } }}>
                  {kos.facilities.map((f) => (
                    <Stack key={f.id} direction="row" spacing={1.25} sx={{ alignItems: 'center', p: 1, borderRadius: 3, transition: 'all .2s', '&:hover': { bgcolor: 'rgba(var(--mui-palette-primary-mainChannel) / 0.04)', '& .ic': { bgcolor: 'primary.main', color: 'primary.contrastText' } } }}>
                      <Box className="ic" sx={{ width: 38, height: 38, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: 'rgba(var(--mui-palette-primary-mainChannel) / 0.06)', color: 'primary.main', flexShrink: 0, transition: 'all .2s' }}>
                        <Icon sx={{ fontSize: 20 }}>{f.icon || 'check'}</Icon>
                      </Box>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{f.name}</Typography>
                    </Stack>
                  ))}
                </Box>
              ) : <Typography color="text.secondary">Belum ada data fasilitas</Typography>}
            </Reveal>

            {kos.description && (
              <Reveal sx={card}>
                <SectionTitle icon="info_outline">Tentang kos ini</SectionTitle>
                <Expandable text={kos.description} />
              </Reveal>
            )}

            {rules.length > 0 && (
              <Reveal sx={card}>
                <SectionTitle icon="gavel">Peraturan kos</SectionTitle>
                <Box sx={{ display: 'grid', gap: 1.25, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
                  {rules.map((r) => (
                    <Stack key={r} direction="row" spacing={1.25} sx={{ alignItems: 'flex-start' }}>
                      <Icon sx={{ fontSize: 20, color: 'secondary.dark', mt: '1px' }}>check_circle</Icon>
                      <Typography color="text.secondary">{r}</Typography>
                    </Stack>
                  ))}
                </Box>
              </Reveal>
            )}

            <Reviews kos={kos} />
          </Stack>

          <Stack spacing={2} sx={{ position: { md: 'sticky' }, top: { md: 72 } }}>
            <Box sx={{ animation: 'fadeUp .7s cubic-bezier(.2,.7,.2,1) 240ms both' }}>
              <BookingPanel kos={kos} canBook={canBook} selected={selected} setSelected={setSelected} onBook={book} />
            </Box>
            <Box sx={{ ...card, p: 2.5, display: 'flex', gap: 1.75, alignItems: 'center' }}>
              <Box sx={{ position: 'relative' }}>
                <UserAvatar name={kos.owner_name} src={kos.owner_avatar} size={52} />
                <Box sx={{ position: 'absolute', right: -2, bottom: -2, width: 20, height: 20, borderRadius: '50%', bgcolor: GOLD, color: '#fff', display: 'grid', placeItems: 'center', border: '2px solid #fff' }}>
                  <Icon sx={{ fontSize: 12 }}>check</Icon>
                </Box>
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary">Dikelola oleh</Typography>
                <Typography sx={{ fontWeight: 700 }} noWrap>{kos.owner_name}</Typography>
                <Typography variant="body2" color="text.secondary">Pemilik sejak {formatDate(kos.owner_since)}</Typography>
              </Box>
            </Box>
          </Stack>
        </Box>
      </Container>

      {room && (
        <Box sx={{ display: { xs: 'flex', md: 'none' }, position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 10, px: 2, py: 1.5, gap: 2, alignItems: 'center', justifyContent: 'space-between', bgcolor: 'glass.main', backdropFilter: 'blur(12px)', borderTop: 1, borderColor: 'divider', boxShadow: '0 -8px 24px rgba(28,37,65,0.08)' }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 800, color: 'primary.main' }}>{rupiah(room.price_monthly)}<Typography component="span" variant="body2" color="text.secondary"> /bln</Typography></Typography>
            <Typography variant="caption" color="text.secondary" noWrap>{room.name}</Typography>
          </Box>
          {canBook && <Button variant="contained" color="secondary" onClick={() => book(room)} sx={{ borderRadius: 999, px: 3, fontWeight: 700, flexShrink: 0 }}>Ajukan Sewa</Button>}
        </Box>
      )}

      <BookingDialog room={bookRoom} onClose={() => setBookRoom(null)} />
    </Box>
  )
}
