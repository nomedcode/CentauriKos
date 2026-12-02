import { useRef, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { Box, Button, ButtonBase, Container, Divider, Icon, IconButton, InputBase, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import CheckIcon from '@mui/icons-material/Check'
import { KOS_TYPES, shortRupiah, useApi } from '../api'
import { useAuth } from '../auth'
import KosCard from '../components/KosCard'
import { Block, KosCardSkeleton, Text } from '../components/Skeletons'

const BUDGETS = [['', 'Berapa saja'], ['1000000', 'Sampai Rp1 jt'], ['1500000', 'Sampai Rp1,5 jt'], ['2000000', 'Sampai Rp2 jt'], ['3000000', 'Sampai Rp3 jt']]

const CATEGORIES = [
  { icon: 'man', label: 'Kos Putra', params: { type: 'putra' } },
  { icon: 'woman', label: 'Kos Putri', params: { type: 'putri' } },
  { icon: 'groups', label: 'Campur', params: { type: 'campur' } },
  { icon: 'savings', label: 'Di bawah 1 jt', params: { max_price: 1000000, sort: 'termurah' } },
  { icon: 'event_available', label: 'Masih tersedia', params: { available: 1 } },
  { icon: 'ac_unit', label: 'Ber-AC', facility: 'AC' },
  { icon: 'bathtub', label: 'KM Dalam', facility: 'Kamar Mandi Dalam' },
  { icon: 'wifi', label: 'WiFi', facility: 'WiFi' },
  { icon: 'directions_car', label: 'Parkir Mobil', facility: 'Parkir Mobil' },
  { icon: 'local_laundry_service', label: 'Laundry', facility: 'Laundry' },
  { icon: 'star', label: 'Rating tinggi', params: { sort: 'rating' } },
]

const STEPS = [
  { icon: 'travel_explore', title: 'Cari & bandingkan', text: 'Saring berdasarkan kota, harga, tipe, dan fasilitas. Lihat foto, ulasan, dan sisa kamar.' },
  { icon: 'send', title: 'Ajukan sewa', text: 'Pilih tipe kamar, tanggal mulai, dan durasi. Pemilik kos meninjau pengajuanmu.' },
  { icon: 'qr_code_2', title: 'Bayar pakai QRIS', text: 'Setelah disetujui, bayar lewat m-banking atau e-wallet apa pun. Status langsung terkonfirmasi.' },
]

const toQuery = (params) => '/search?' + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null))

function Segment({ label, children, last }) {
  return (
    <Box sx={{ flex: 1, minWidth: 0, px: 2, py: 1, borderRight: { md: last ? 0 : 1 }, borderBottom: { xs: last ? 0 : 1, md: 0 }, borderColor: { xs: 'divider', md: 'divider' } }}>
      <Typography variant="caption" sx={{ fontWeight: 600, display: 'block' }}>{label}</Typography>
      {children}
    </Box>
  )
}

function SearchBar({ cities }) {
  const navigate = useNavigate()
  const [form, setForm] = useState({ q: '', city: '', type: '', max_price: '' })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const selectProps = { variant: 'standard', slotProps: { input: { disableUnderline: true }, select: { displayEmpty: true } } }

  return (
    <Paper component="form" onSubmit={(e) => { e.preventDefault(); navigate(toQuery(form)) }} variant="outlined" sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, alignItems: { md: 'center' }, boxShadow: '0 4px 16px rgba(0,0,0,0.06)', maxWidth: 960 }}>
      <Segment label="Cari">
        <InputBase fullWidth placeholder="Nama kos, alamat, atau daerah" value={form.q} onChange={set('q')} sx={{ fontSize: 14 }} />
      </Segment>
      <Segment label="Kota">
        <TextField select value={form.city} onChange={set('city')} {...selectProps}>
          <MenuItem value="">Semua kota</MenuItem>
          {(cities || []).map((c) => <MenuItem key={c.city} value={c.city}>{c.city}</MenuItem>)}
        </TextField>
      </Segment>
      <Segment label="Tipe">
        <TextField select value={form.type} onChange={set('type')} {...selectProps}>
          <MenuItem value="">Semua tipe</MenuItem>
          {Object.entries(KOS_TYPES).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
        </TextField>
      </Segment>
      <Segment label="Budget per bulan" last>
        <TextField select value={form.max_price} onChange={set('max_price')} {...selectProps}>
          {BUDGETS.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
        </TextField>
      </Segment>
      <Box sx={{ p: 1 }}>
        <Button type="submit" variant="contained" size="large" startIcon={<SearchIcon />} fullWidth sx={{ px: 3, py: 1.5 }}>Cari</Button>
      </Box>
    </Paper>
  )
}

function Categories({ facilities }) {
  const navigate = useNavigate()
  const open = (c) => {
    if (c.params) return navigate(toQuery(c.params))
    const f = (facilities || []).find((x) => x.name === c.facility)
    navigate(toQuery(f ? { facilities: f.id } : {}))
  }
  return (
    <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
      {CATEGORIES.map((c) => (
        <ButtonBase key={c.label} onClick={() => open(c)} sx={{ flexDirection: 'column', gap: 0.5, px: 2, py: 1, minWidth: 96, borderRadius: 1, color: 'text.secondary', borderBottom: 2, borderColor: 'transparent', '&:hover': { color: 'text.primary', borderColor: 'text.primary' } }}>
          <Icon>{c.icon}</Icon>
          <Typography variant="caption" sx={{ fontWeight: 500, whiteSpace: 'nowrap' }}>{c.label}</Typography>
        </ButtonBase>
      ))}
    </Stack>
  )
}

function SectionHeader({ title, subtitle, action }) {
  return (
    <Stack direction="row" sx={{ mb: 2, justifyContent: 'space-between', alignItems: 'flex-end', gap: 2 }}>
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 700, letterSpacing: '-0.01em' }}>{title}</Typography>
        {subtitle && <Typography color="text.secondary">{subtitle}</Typography>}
      </Box>
      {action}
    </Stack>
  )
}

const ROW_SX = {
  display: 'grid',
  gridAutoFlow: 'column',
  gridAutoColumns: { xs: '78%', sm: 'calc((100% - 18px) / 2)', md: 'calc((100% - 36px) / 3)', lg: 'calc((100% - 54px) / 4)', xl: 'calc((100% - 72px) / 5)' },
  gap: 3,
  overflowX: 'auto',
  scrollSnapType: 'x mandatory',
  scrollbarWidth: 'none',
  '&::-webkit-scrollbar': { display: 'none' },
  '& > *': { scrollSnapAlign: 'start' },
}

function KosRow({ title, subtitle, params, onlyRated }) {
  const { data, loading } = useApi('properties/search.php', { ...params, limit: 12 })
  const ref = useRef(null)
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' })
  const items = (data?.items || []).filter((k) => !onlyRated || k.rating)
  if (!loading && !items.length) return null

  return (
    <Box component="section" sx={{ mt: 7 }}>
      <SectionHeader title={title} subtitle={subtitle} action={(
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexShrink: 0 }}>
          <Button component={RouterLink} to={toQuery(params)} size="small" color="inherit">Lihat semua</Button>
          <IconButton size="small" onClick={() => scroll(-1)} sx={{ border: 1, borderColor: 'divider', display: { xs: 'none', sm: 'inline-flex' } }}><ChevronLeftIcon fontSize="small" /></IconButton>
          <IconButton size="small" onClick={() => scroll(1)} sx={{ border: 1, borderColor: 'divider', display: { xs: 'none', sm: 'inline-flex' } }}><ChevronRightIcon fontSize="small" /></IconButton>
        </Stack>
      )} />
      {loading ? (
        <Box sx={ROW_SX}>{Array.from({ length: 5 }, (_, i) => <KosCardSkeleton key={i} />)}</Box>
      ) : (
        <Box ref={ref} sx={ROW_SX}>
          {items.map((k) => <KosCard key={k.id} kos={k} />)}
        </Box>
      )}
    </Box>
  )
}

const CITY_GRID = { display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(min(240px, 100%), 1fr))' }

function Cities({ cities }) {
  if (cities && !cities.length) return null
  return (
    <Box component="section" sx={{ mt: 7 }}>
      <SectionHeader title="Jelajahi kota" subtitle="Kos di kota-kota pilihan" />
      <Box sx={CITY_GRID}>
        {!cities && Array.from({ length: 4 }, (_, i) => (
          <Stack key={i} direction="row" spacing={2} sx={{ p: 1, alignItems: 'center' }}>
            <Block width={64} height={64} sx={{ flexShrink: 0 }} />
            <Box sx={{ flex: 1 }}>
              <Text width="60%" />
              <Text variant="body2" width="80%" />
            </Box>
          </Stack>
        ))}
        {(cities || []).slice(0, 8).map((c) => (
          <ButtonBase key={c.city} component={RouterLink} to={toQuery({ city: c.city })} sx={{ justifyContent: 'flex-start', gap: 2, p: 1, borderRadius: 1, textAlign: 'left', '&:hover': { bgcolor: 'grey.100' } }}>
            <Box sx={{ width: 64, height: 64, borderRadius: 1, overflow: 'hidden', bgcolor: 'grey.200', flexShrink: 0, display: 'grid', placeItems: 'center', color: 'grey.600' }}>
              {c.cover ? <Box component="img" src={c.cover} alt={c.city} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Icon>location_city</Icon>}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 600 }} noWrap>{c.city}</Typography>
              <Typography variant="body2" color="text.secondary">{c.count} kos · mulai {shortRupiah(c.min_price)}</Typography>
            </Box>
          </ButtonBase>
        ))}
      </Box>
    </Box>
  )
}

function HowItWorks() {
  return (
    <Box component="section" sx={{ mt: 8 }}>
      <SectionHeader title="Sewa kos tanpa ribet" subtitle="Dari cari sampai bayar, semua dalam satu tempat" />
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}>
        {STEPS.map((s, i) => (
          <Paper key={s.title} variant="outlined" sx={{ p: 3 }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
              <Box sx={{ width: 44, height: 44, borderRadius: 1, bgcolor: 'grey.100', display: 'grid', placeItems: 'center' }}><Icon>{s.icon}</Icon></Box>
              <Typography variant="h4" sx={{ fontWeight: 700, color: 'grey.300' }}>{String(i + 1).padStart(2, '0')}</Typography>
            </Stack>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>{s.title}</Typography>
            <Typography color="text.secondary">{s.text}</Typography>
          </Paper>
        ))}
      </Box>
    </Box>
  )
}

function OwnerCta() {
  const { user } = useAuth()
  if (user && user.role !== 'owner') return null
  const to = user ? '/owner/properties/new' : '/register?role=owner'
  return (
    <Box component="section" sx={{ mt: 8, bgcolor: 'primary.main', color: 'primary.contrastText', borderRadius: 1, p: { xs: 3, md: 5 }, display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1.2fr 1fr' }, alignItems: 'center' }}>
      <Box>
        <Typography variant="overline" sx={{ opacity: 0.7, letterSpacing: '0.1em' }}>Untuk pemilik kos</Typography>
        <Typography variant="h4" sx={{ fontWeight: 700, letterSpacing: '-0.02em', mb: 1 }}>Punya kos? Isi kamar kosongmu lebih cepat.</Typography>
        <Typography sx={{ opacity: 0.8, mb: 3 }}>Pasang iklan kos, terima pengajuan, dan terima pembayaran QRIS tanpa repot menagih.</Typography>
        <Button component={RouterLink} to={to} variant="contained" size="large" sx={{ bgcolor: '#fff', color: 'primary.main', '&:hover': { bgcolor: 'grey.200' } }}>
          {user ? 'Tambah kos' : 'Daftarkan kos'}
        </Button>
      </Box>
      <Stack spacing={1.5}>
        {['Gratis memasang kos, biaya layanan ditanggung penyewa', 'Kelola pengajuan sewa dan ketersediaan kamar', 'Pembayaran tercatat otomatis, tarik saldo ke rekening bank'].map((t) => (
          <Stack key={t} direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 28, height: 28, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.12)', display: 'grid', placeItems: 'center', flexShrink: 0 }}><CheckIcon fontSize="small" /></Box>
            <Typography>{t}</Typography>
          </Stack>
        ))}
      </Stack>
    </Box>
  )
}

export default function Home() {
  const { data: cities } = useApi('properties/cities.php')
  const { data: facilities } = useApi('facilities.php')
  const total = (cities || []).reduce((sum, c) => sum + c.count, 0)

  return (
    <Box sx={{ bgcolor: 'background.paper' }}>
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Container maxWidth="xl" sx={{ pt: { xs: 5, md: 9 }, pb: 3 }}>
          <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: '0.1em' }}>Sewa kos bulanan · bayar pakai QRIS</Typography>
          <Typography component="h1" sx={{ fontSize: { xs: 34, md: 56 }, fontWeight: 700, lineHeight: 1.08, letterSpacing: '-0.03em', maxWidth: 760, mb: 2 }}>
            Temukan kos yang terasa seperti rumah.
          </Typography>
          <Typography color="text.secondary" sx={{ fontSize: { md: 18 }, maxWidth: 560, mb: 4 }}>
            {total ? `${total} kos di ${cities.length} kota siap kamu bandingkan. ` : ''}Lihat foto, fasilitas, dan ulasan, lalu ajukan sewa dalam hitungan menit.
          </Typography>
          <SearchBar cities={cities} />
          <Box sx={{ mt: 5 }}>
            <Categories facilities={facilities} />
          </Box>
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ pb: 8 }}>
        <KosRow title="Baru ditambahkan" subtitle="Kos terbaru dari para pemilik" params={{ sort: 'terbaru' }} />
        <Cities cities={cities} />
        <KosRow title="Paling disukai penyewa" subtitle="Rating tertinggi dari ulasan penyewa" params={{ sort: 'rating' }} onlyRated />
        <KosRow title="Ramah di kantong" subtitle="Mulai dari harga termurah" params={{ sort: 'termurah' }} />
        <HowItWorks />
        <OwnerCta />
      </Container>

      <Divider />
      <Container maxWidth="xl" sx={{ py: 3 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between', color: 'text.secondary' }}>
          <Typography variant="body2">© {new Date().getFullYear()} Centauri Kos</Typography>
          <Stack direction="row" sx={{ flexWrap: 'wrap', columnGap: 2, rowGap: 0.5 }}>
            <Typography variant="body2" component={RouterLink} to="/search" sx={{ color: 'inherit', textDecoration: 'none' }}>Cari kos</Typography>
            <Typography variant="body2" component={RouterLink} to="/register?role=owner" sx={{ color: 'inherit', textDecoration: 'none' }}>Daftarkan kos</Typography>
            <Typography variant="body2" component={RouterLink} to="/terms" sx={{ color: 'inherit', textDecoration: 'none' }}>Syarat & Ketentuan</Typography>
            <Typography variant="body2" component={RouterLink} to="/privacy" sx={{ color: 'inherit', textDecoration: 'none' }}>Kebijakan Privasi</Typography>
          </Stack>
        </Stack>
      </Container>
    </Box>
  )
}
