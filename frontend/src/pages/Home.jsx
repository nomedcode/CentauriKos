import { useRef, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { Box, Button, ButtonBase, Container, Icon, IconButton, InputBase, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { KOS_TYPES, shortRupiah, useApi } from '../api'
import KosCard from '../components/KosCard'
import heroImage from '../assets/hero.jpg'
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
    <Paper component="form" onSubmit={(e) => { e.preventDefault(); navigate(toQuery(form)) }} elevation={0} sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, alignItems: { md: 'center' }, boxShadow: '0 4px 16px rgba(0,0,0,0.06)', maxWidth: 960, mx: 'auto', overflow: 'hidden' }}>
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
      <Button type="submit" variant="contained" size="large" startIcon={<SearchIcon />} sx={{ alignSelf: 'stretch', borderRadius: 0, px: 4, py: 1.5 }}>Cari</Button>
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
    <Box sx={{ overflowX: 'auto', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
      <Stack direction="row" spacing={1} sx={{ width: 'max-content', mx: 'auto' }}>
        {CATEGORIES.map((c) => (
          <ButtonBase key={c.label} onClick={() => open(c)} sx={{ flexDirection: 'column', gap: 0.5, px: 2, pt: 1, pb: 1.5, minWidth: 96, color: 'text.secondary', borderBottom: 2, borderColor: 'transparent', '&:hover': { color: 'text.primary', borderColor: 'text.primary' } }}>
            <Icon>{c.icon}</Icon>
            <Typography variant="caption" sx={{ fontWeight: 500, whiteSpace: 'nowrap' }}>{c.label}</Typography>
          </ButtonBase>
        ))}
      </Stack>
    </Box>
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

export default function Home() {
  const { data: cities } = useApi('properties/cities.php')
  const { data: facilities } = useApi('facilities.php')

  return (
    <Box sx={{ bgcolor: 'background.paper' }}>
      <Box sx={{ backgroundImage: `url(${heroImage})`, backgroundSize: 'cover', backgroundPosition: 'center 40%' }}>
        <Box sx={{ bgcolor: 'rgba(0, 0, 0, 0.45)' }}>
          <Container maxWidth="xl" sx={{ pt: { xs: 26, md: 44 }, pb: { xs: 8, md: 12 } }}>
            <Typography component="h1" sx={{ color: '#fff', fontSize: { xs: 34, md: 56 }, fontWeight: 700, lineHeight: 1.08, letterSpacing: '-0.03em', maxWidth: 760, mx: 'auto', mb: 5, textAlign: 'center' }}>
              Temukan kos yang terasa seperti rumah.
            </Typography>
            <SearchBar cities={cities} />
          </Container>
        </Box>
      </Box>
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Container maxWidth="xl" sx={{ pt: 2 }}>
          <Categories facilities={facilities} />
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ pb: 8 }}>
        <KosRow title="Baru ditambahkan" subtitle="Kos terbaru dari para pemilik" params={{ sort: 'terbaru' }} />
        <Cities cities={cities} />
        <KosRow title="Paling disukai penyewa" subtitle="Rating tertinggi dari ulasan penyewa" params={{ sort: 'rating' }} onlyRated />
        <KosRow title="Ramah di kantong" subtitle="Mulai dari harga termurah" params={{ sort: 'termurah' }} />
      </Container>

    </Box>
  )
}
