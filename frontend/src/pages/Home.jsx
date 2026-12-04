import { useEffect, useRef, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { Box, Button, ButtonBase, Container, Icon, IconButton, InputBase, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material'
import { NAVY } from '../theme'
import { FINE_POINTER, LITE } from '../perf'
import SearchIcon from '@mui/icons-material/Search'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import { KOS_TYPES, shortRupiah, useApi } from '../api'
import { useAuth } from '../auth'
import KosCard from '../components/KosCard'
import Reveal from '../components/Reveal'
import Constellation from '../components/Constellation'
import NightSky from '../components/NightSky'
import heroImage from '../assets/hero.jpg'
import { Block, KosCardSkeleton } from '../components/Skeletons'

const GOLD = '#d4a24c'
const BUDGETS = [['', 'Berapa saja'], ['1000000', 'Sampai Rp1 jt'], ['1500000', 'Sampai Rp1,5 jt'], ['2000000', 'Sampai Rp2 jt'], ['3000000', 'Sampai Rp3 jt']]
const HERO_WORDS = ['rumah.', 'keluarga.', 'tempat pulang.']

// `group` draws a thin divider between kinds of shortcut; `color` tints the icon tile.
const CATEGORIES = [
  { group: 'tipe', color: '#3b6fd8', icon: 'man', label: 'Kos Putra', params: { type: 'putra' } },
  { group: 'tipe', color: '#d4577f', icon: 'woman', label: 'Kos Putri', params: { type: 'putri' } },
  { group: 'tipe', color: '#7c5cd6', icon: 'groups', label: 'Campur', params: { type: 'campur' } },
  { group: 'cepat', color: '#2f9e6e', icon: 'savings', label: 'Di bawah 1 jt', params: { max_price: 1000000, sort: 'termurah' } },
  { group: 'cepat', color: '#1f96ab', icon: 'event_available', label: 'Masih tersedia', params: { available: 1 } },
  { group: 'cepat', color: '#c98a1e', icon: 'star', label: 'Rating tinggi', params: { sort: 'rating' } },
  { group: 'fasilitas', color: '#3a9bd9', icon: 'ac_unit', label: 'Ber-AC', facility: 'AC' },
  { group: 'fasilitas', color: '#4a6fb5', icon: 'bathtub', label: 'KM Dalam', facility: 'Kamar Mandi Dalam' },
  { group: 'fasilitas', color: '#6a63d0', icon: 'wifi', label: 'WiFi', facility: 'WiFi' },
  { group: 'fasilitas', color: '#5d6272', icon: 'directions_car', label: 'Parkir Mobil', facility: 'Parkir Mobil' },
  { group: 'fasilitas', color: '#2c8fb0', icon: 'local_laundry_service', label: 'Laundry', facility: 'Laundry' },
]

const STEPS = [
  { icon: 'travel_explore', title: 'Cari & bandingkan', text: 'Filter berdasarkan kota, harga, tipe, dan fasilitas. Lihat foto asli dan ulasan penyewa.' },
  { icon: 'how_to_reg', title: 'Ajukan sewa', text: 'Pilih tipe kamar dan tanggal masuk. Pemilik kos akan meninjau dan menyetujui pengajuanmu.' },
  { icon: 'qr_code_2', title: 'Bayar via QRIS', text: 'Bayar aman lewat QRIS dari aplikasi bank atau e-wallet mana pun. Kamar langsung jadi milikmu.' },
]

const toQuery = (params) => '/search?' + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null))

function RotatingWord() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % HERO_WORDS.length), 2800)
    return () => clearInterval(t)
  }, [])
  return (
    <Box component="span" sx={{ display: 'inline-block', minWidth: { md: '6.2em' }, textAlign: 'left' }}>
      <Box key={i} component="span" sx={{ display: 'inline-block', color: GOLD, fontStyle: 'italic', fontFamily: '"Playfair Display", Georgia, serif', fontWeight: 600, animation: 'fadeUp .6s cubic-bezier(.2,.7,.2,1)' }}>
        {HERO_WORDS[i]}
      </Box>
    </Box>
  )
}

function Segment({ label, icon, children, last }) {
  return (
    <Box sx={{
      flex: 1, minWidth: 0, px: 2.5, py: 1.25, borderRadius: 3, display: 'flex', gap: 1.25, alignItems: 'center', position: 'relative', transition: 'background-color .2s',
      color: '#fff',
      '&:hover, &:focus-within': { bgcolor: 'rgba(255,255,255,0.10)' },
      '&::after': last ? {} : { content: '""', position: 'absolute', right: 0, top: '22%', bottom: '22%', width: '1px', bgcolor: 'rgba(255,255,255,0.18)', display: { xs: 'none', md: 'block' } },
      '& .MuiInputBase-root, & .MuiSelect-select': { color: '#fff' },
      '& .MuiSelect-icon': { color: 'rgba(255,255,255,0.7)' },
      '& input::placeholder': { color: 'rgba(255,255,255,0.6)', opacity: 1 },
    }}>
      <Icon sx={{ color: GOLD, fontSize: 22 }}>{icon}</Icon>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="caption" sx={{ fontWeight: 600, display: 'block', letterSpacing: '0.02em', fontSize: 12, color: 'rgba(255,255,255,0.62)' }}>{label}</Typography>
        {children}
      </Box>
    </Box>
  )
}

function SearchBar({ cities }) {
  const navigate = useNavigate()
  const [form, setForm] = useState({ q: '', city: '', type: '', max_price: '' })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const selectProps = { variant: 'standard', slotProps: { input: { disableUnderline: true }, select: { displayEmpty: true } } }

  return (
    <Paper component="form" onSubmit={(e) => { e.preventDefault(); navigate(toQuery(form)) }} elevation={0} sx={{
      display: 'flex', flexDirection: { xs: 'column', md: 'row' }, alignItems: { md: 'center' }, gap: 0.5, p: 1, maxWidth: 1000, mx: 'auto', borderRadius: 5, textAlign: 'left',
      bgcolor: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)',
      border: '1px solid rgba(255,255,255,0.22)',
      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 24px 60px rgba(8,12,24,0.35)', transition: 'box-shadow .3s, background-color .3s',
      '&:hover': { bgcolor: 'rgba(255,255,255,0.15)' },
      '&:focus-within': { bgcolor: 'rgba(255,255,255,0.16)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 24px 60px rgba(8,12,24,0.35), 0 0 0 1px rgba(255,255,255,0.35)' },
    }}>
      <Segment label="Cari" icon="search">
        <InputBase fullWidth placeholder="Nama kos, alamat, atau daerah" value={form.q} onChange={set('q')} sx={{ fontSize: 15 }} />
      </Segment>
      <Segment label="Kota" icon="location_on">
        <TextField select value={form.city} onChange={set('city')} {...selectProps}>
          <MenuItem value="">Semua kota</MenuItem>
          {(cities || []).map((c) => <MenuItem key={c.city} value={c.city}>{c.city}</MenuItem>)}
        </TextField>
      </Segment>
      <Segment label="Tipe" icon="person_outline">
        <TextField select value={form.type} onChange={set('type')} {...selectProps}>
          <MenuItem value="">Semua tipe</MenuItem>
          {Object.entries(KOS_TYPES).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
        </TextField>
      </Segment>
      <Segment label="Budget per bulan" icon="payments" last>
        <TextField select value={form.max_price} onChange={set('max_price')} {...selectProps}>
          {BUDGETS.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
        </TextField>
      </Segment>
      <Button type="submit" variant="contained" size="large" startIcon={<SearchIcon />} sx={{
        alignSelf: 'stretch', borderRadius: 3.5, px: 4, py: 1.75, fontWeight: 700, minWidth: 130,
        bgcolor: 'rgba(255,255,255,0.95)', color: NAVY,
        transition: 'transform .2s, box-shadow .2s, background-color .2s', '&:hover': { bgcolor: '#fff', transform: 'translateY(-1px)', boxShadow: '0 10px 24px rgba(0,0,0,0.25)' },
      }}>Cari</Button>
    </Paper>
  )
}

function Hero({ cities }) {
  const total = (cities || []).reduce((sum, c) => sum + Number(c.count || 0), 0)
  const fade = (ms) => ({ animation: `fadeUp .8s cubic-bezier(.2,.7,.2,1) ${ms}ms both` })
  const sky = useRef(null)
  const bg = useRef(null)
  // Parallax: constellation drifts with the cursor, photo drifts the other way.
  // Mouse-only (no point on touch), skipped on lite devices, and at most one style write per frame.
  const frame = useRef(0)
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      if (sky.current) sky.current.style.transform = `translate3d(${x * 28}px, ${y * 20}px, 0)`
      if (bg.current) bg.current.style.transform = `translate3d(${x * -10}px, ${y * -8}px, 0)`
    })
  }
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  const parallax = FINE_POINTER && !LITE
  const layer = parallax ? { transition: 'transform .4s ease-out', willChange: 'transform' } : {}

  return (
    <Box onMouseMove={parallax ? onMove : undefined} sx={{ position: 'relative', overflow: 'hidden', bgcolor: 'night.main' }}>
      <Box ref={bg} sx={{ position: 'absolute', inset: -16, ...layer }}>
        <Box sx={{ position: 'absolute', inset: 0, backgroundImage: `url(${heroImage})`, backgroundSize: 'cover', backgroundPosition: 'center 40%', animation: 'heroZoom 18s ease-out both' }} />
      </Box>
      <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(15,22,41,0.78) 0%, rgba(15,22,41,0.45) 40%, rgba(15,22,41,0.92) 100%)' }} />
      <Box ref={sky} sx={{ position: 'absolute', right: { md: '2%', lg: '5%' }, top: 64, width: { md: 420, lg: 520 }, display: { xs: 'none', md: 'block' }, ...layer }}>
        <Constellation />
      </Box>
      <Container maxWidth="xl" sx={{ position: 'relative', pt: { xs: 20, md: 30 }, pb: { xs: 8, md: 12 }, textAlign: 'center' }}>
        {total > 0 && (
          <Box sx={{ ...fade(0), display: 'inline-flex', alignItems: 'center', gap: 1, px: 2, py: 0.75, mb: 3, borderRadius: 999, color: '#fff', fontSize: 13, fontWeight: 500, bgcolor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.22)', backdropFilter: 'blur(8px)' }}>
            <Box component="span" sx={{ color: GOLD }}>✦</Box> {total}+ kos pilihan di {cities.length} kota
          </Box>
        )}
        <Typography component="h1" sx={{ ...fade(120), color: '#fff', fontSize: { xs: 36, md: 62 }, fontWeight: 700, lineHeight: 1.08, letterSpacing: '-0.03em', maxWidth: 900, mx: 'auto', mb: 2 }}>
          Temukan kos yang terasa seperti <RotatingWord />
        </Typography>
        <Typography sx={{ ...fade(240), color: 'rgba(255,255,255,0.78)', fontSize: { xs: 16, md: 19 }, maxWidth: 620, mx: 'auto', mb: 5 }}>
          Foto asli, harga transparan, dan pembayaran aman. Cari kos impianmu dalam hitungan menit.
        </Typography>
        <Box sx={fade(360)}><SearchBar cities={cities} /></Box>
        {cities?.length > 0 && (
          <Stack direction="row" sx={{ ...fade(480), mt: 3, gap: 1, flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
            <Typography sx={{ color: 'rgba(255,255,255,0.65)', fontSize: 14, mr: 0.5 }}>Populer:</Typography>
            {cities.slice(0, 5).map((c) => (
              <ButtonBase key={c.city} component={RouterLink} to={toQuery({ city: c.city })} sx={{ px: 1.75, py: 0.6, borderRadius: 999, fontSize: 13, color: '#fff', border: '1px solid rgba(255,255,255,0.25)', transition: 'all .2s', '&:hover': { bgcolor: '#fff', color: NAVY, borderColor: '#fff' } }}>
                {c.city}
              </ButtonBase>
            ))}
          </Stack>
        )}
      </Container>
    </Box>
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
    <Box sx={{ position: 'sticky', top: 48, zIndex: 5, bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider', boxShadow: '0 6px 20px -12px rgba(28,37,65,0.18)' }}>
      <Container maxWidth="xl" sx={{ px: { xs: 0, sm: 2 } }}>
        <Box sx={{
          overflowX: 'auto', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' }, pt: 1.25, pb: 1,
          maskImage: { xs: 'linear-gradient(90deg, transparent, #000 16px, #000 calc(100% - 24px), transparent)', lg: 'none' },
        }}>
          <Stack direction="row" sx={{ width: 'max-content', mx: 'auto', px: { xs: 2, sm: 0 }, alignItems: 'center', gap: { xs: 0.5, md: 1 } }}>
            {CATEGORIES.map((c, i) => (
              <Stack key={c.label} direction="row" sx={{ alignItems: 'center', gap: { xs: 0.5, md: 1 } }}>
                {i > 0 && c.group !== CATEGORIES[i - 1].group && <Box sx={{ width: '1px', height: 34, bgcolor: 'divider', mx: { xs: 0.5, md: 1.5 } }} />}
                <ButtonBase onClick={() => open(c)} sx={{
                  position: 'relative', flexDirection: 'column', gap: 0.6, px: 1.25, pt: 0.5, pb: 1, minWidth: 76, borderRadius: 3, color: 'text.secondary',
                  transition: 'color .2s',
                  '& .tile': { transition: 'transform .3s cubic-bezier(.34,1.56,.64,1), background-color .2s, color .2s, box-shadow .2s' },
                  '&::after': { content: '""', position: 'absolute', bottom: 0, left: '50%', width: 22, height: 3, borderRadius: 3, bgcolor: c.color, transform: 'translateX(-50%) scaleX(0)', transition: 'transform .25s' },
                  '&:hover, &.Mui-focusVisible': {
                    color: 'text.primary',
                    '& .tile': { transform: 'translateY(-3px) rotate(-6deg)', bgcolor: c.color, color: '#fff', boxShadow: `0 8px 16px -6px ${c.color}99` },
                    '&::after': { transform: 'translateX(-50%) scaleX(1)' },
                  },
                  '&:active .tile': { transform: 'scale(0.9)' },
                }}>
                  <Box className="tile" sx={{ width: 38, height: 38, borderRadius: 3, display: 'grid', placeItems: 'center', bgcolor: `${c.color}1a`, color: c.color }}>
                    <Icon sx={{ fontSize: 21 }}>{c.icon}</Icon>
                  </Box>
                  <Typography sx={{ fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap' }}>{c.label}</Typography>
                </ButtonBase>
              </Stack>
            ))}
          </Stack>
        </Box>
      </Container>
    </Box>
  )
}

function SectionHeader({ eyebrow, title, subtitle, action }) {
  return (
    <Stack direction="row" sx={{ mb: 3, justifyContent: 'space-between', alignItems: 'flex-end', gap: 2 }}>
      <Box>
        {eyebrow && <Typography sx={{ color: 'secondary.dark', fontWeight: 700, fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase', mb: 0.5 }}>✦ {eyebrow}</Typography>}
        <Typography variant="h5" sx={{ fontWeight: 700, letterSpacing: '-0.02em', fontSize: { xs: 22, md: 28 } }}>{title}</Typography>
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
  py: 1.5,
  mx: -1,
  px: 1,
  '&::-webkit-scrollbar': { display: 'none' },
  '& > *': { scrollSnapAlign: 'start' },
}

const arrowSx = { border: 1, borderColor: 'divider', bgcolor: 'background.paper', display: { xs: 'none', sm: 'inline-flex' }, transition: 'all .2s', '&:hover': { bgcolor: 'primary.main', color: 'primary.contrastText', borderColor: 'primary.main' }, '&.Mui-disabled': { opacity: 0.4 } }

function KosRow({ eyebrow, title, subtitle, params, onlyRated }) {
  const { data, loading } = useApi('properties/search.php', { ...params, limit: 12 })
  const ref = useRef(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  const items = (data?.items || []).filter((k) => !onlyRated || k.rating)
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' })
  const onScroll = () => {
    const el = ref.current
    if (el) setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 })
  }
  useEffect(onScroll, [items.length])
  if (!loading && !items.length) return null

  return (
    <Reveal component="section" sx={{ mt: 8 }}>
      <SectionHeader eyebrow={eyebrow} title={title} subtitle={subtitle} action={(
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexShrink: 0 }}>
          <Button component={RouterLink} to={toQuery(params)} size="small" color="inherit" endIcon={<ArrowForwardIcon sx={{ transition: 'transform .2s' }} />} sx={{ fontWeight: 600, '&:hover .MuiSvgIcon-root': { transform: 'translateX(3px)' } }}>Lihat semua</Button>
          <IconButton size="small" disabled={edge.start} onClick={() => scroll(-1)} sx={arrowSx}><ChevronLeftIcon fontSize="small" /></IconButton>
          <IconButton size="small" disabled={edge.end} onClick={() => scroll(1)} sx={arrowSx}><ChevronRightIcon fontSize="small" /></IconButton>
        </Stack>
      )} />
      {loading ? (
        <Box sx={ROW_SX}>{Array.from({ length: 5 }, (_, i) => <KosCardSkeleton key={i} />)}</Box>
      ) : (
        <Box ref={ref} onScroll={onScroll} sx={ROW_SX}>
          {items.map((k, i) => (
            <Box key={k.id} sx={{ animation: `fadeUp .6s cubic-bezier(.2,.7,.2,1) ${Math.min(i, 6) * 70}ms both` }}><KosCard kos={k} /></Box>
          ))}
        </Box>
      )}
    </Reveal>
  )
}

function Cities({ cities }) {
  if (cities && !cities.length) return null
  return (
    <Reveal component="section" sx={{ mt: 10 }}>
      <SectionHeader eyebrow="Jelajahi" title="Kos di kota pilihan" subtitle="Temukan hunian di area favoritmu" />
      <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: 'repeat(auto-fill, minmax(min(280px, 100%), 1fr))' }}>
        {!cities && Array.from({ length: 3 }, (_, i) => <Block key={i} height={200} sx={{ borderRadius: 4 }} />)}
        {(cities || []).slice(0, 8).map((c, i) => (
          <Reveal key={c.city} delay={i * 90}>
            <ButtonBase component={RouterLink} to={toQuery({ city: c.city })} sx={{
              display: 'block', position: 'relative', width: '100%', aspectRatio: '16 / 10', borderRadius: 4, overflow: 'hidden', bgcolor: 'night.main', textAlign: 'left',
              '& img': { transition: 'transform .6s cubic-bezier(.2,.7,.2,1)' }, '& .arrow': { transition: 'all .3s' },
              '&:hover img': { transform: 'scale(1.08)' }, '&:hover .arrow': { bgcolor: GOLD, color: NAVY, transform: 'rotate(-45deg)' },
            }}>
              {c.cover ? <Box component="img" src={c.cover} alt={c.city} sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : <Icon sx={{ color: '#fff', fontSize: 48, m: 4 }}>location_city</Icon>}
              <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(15,22,41,0) 35%, rgba(15,22,41,0.85) 100%)' }} />
              <Stack direction="row" sx={{ position: 'absolute', left: 18, right: 18, bottom: 16, alignItems: 'flex-end', justifyContent: 'space-between', color: '#fff' }}>
                <Box>
                  <Typography sx={{ fontWeight: 700, fontSize: 22, letterSpacing: '-0.01em' }}>{c.city}</Typography>
                  <Typography variant="body2" sx={{ opacity: 0.85 }}>{c.count} kos · mulai {shortRupiah(c.min_price)}</Typography>
                </Box>
                <Box className="arrow" sx={{ width: 38, height: 38, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'rgba(255,255,255,0.22)', border: '1px solid rgba(255,255,255,0.3)' }}>
                  <ArrowForwardIcon fontSize="small" />
                </Box>
              </Stack>
            </ButtonBase>
          </Reveal>
        ))}
      </Box>
    </Reveal>
  )
}

function HowItWorks() {
  return (
    <Reveal component="section" sx={{ mt: 10 }}>
      <SectionHeader eyebrow="Cara kerja" title="Sewa kos jadi semudah 1-2-3" />
      <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}>
        {STEPS.map((s, i) => (
          <Reveal key={s.title} delay={i * 120}>
            <Box sx={{
              height: '100%', p: 3.5, borderRadius: 4, border: 1, borderColor: 'divider', bgcolor: 'background.paper', position: 'relative', overflow: 'hidden', transition: 'all .3s',
              '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 18px 40px rgba(28,37,65,0.10)', borderColor: 'transparent', '& .badge': { bgcolor: 'primary.main', color: '#fff' } },
            }}>
              <Typography sx={{ position: 'absolute', right: 18, top: 0, fontSize: 96, fontStyle: 'italic', fontFamily: '"Playfair Display", Georgia, serif', color: 'rgba(212,162,76,0.14)', lineHeight: 1 }}>{'αβγ'[i]}</Typography>
              <Box className="badge" sx={{ width: 52, height: 52, borderRadius: 3, display: 'grid', placeItems: 'center', bgcolor: 'rgba(212,162,76,0.15)', color: 'secondary.dark', mb: 2.5, transition: 'all .3s' }}>
                <Icon>{s.icon}</Icon>
              </Box>
              <Typography sx={{ fontWeight: 700, fontSize: 18, mb: 1 }}>{s.title}</Typography>
              <Typography color="text.secondary" sx={{ lineHeight: 1.6 }}>{s.text}</Typography>
            </Box>
          </Reveal>
        ))}
      </Box>
    </Reveal>
  )
}

function OwnerCta() {
  const { user, openAuth } = useAuth()
  const navigate = useNavigate()
  if (user && user.role !== 'owner') return null
  const go = () => (user ? navigate('/owner/properties/new') : openAuth('register', { role: 'owner' }))

  return (
    <Reveal component="section" sx={{ mt: 10 }}>
      <Box sx={{
        position: 'relative', overflow: 'hidden', borderRadius: 6, px: { xs: 3.5, md: 7 }, py: { xs: 5, md: 7 }, color: '#fff',
        boxShadow: '0 30px 60px -20px rgba(15,22,41,0.45)',
      }}>
        <NightSky />
        <Box sx={{ position: 'absolute', right: { md: '3%', lg: '6%' }, top: '50%', transform: 'translateY(-50%)', width: { md: 380, lg: 440 }, display: { xs: 'none', md: 'block' } }}>
          <Constellation dust={false} />
        </Box>
        <Box sx={{ position: 'relative', maxWidth: 560 }}>
          <Typography sx={{ color: GOLD, fontWeight: 700, fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase', mb: 1 }}>Untuk pemilik kos</Typography>
          <Typography sx={{ fontWeight: 700, fontSize: { xs: 26, md: 36 }, lineHeight: 1.15, letterSpacing: '-0.02em', mb: 1.5 }}>Punya kos? Isi kamar kosongmu lebih cepat.</Typography>
          <Typography sx={{ color: 'rgba(255,255,255,0.75)', mb: 4, fontSize: 16 }}>Daftarkan kos gratis, terima booking online, dan dana sewa langsung masuk ke saldo kamu.</Typography>
          <Button onClick={go} variant="contained" color="secondary" size="large" endIcon={<ArrowForwardIcon />} sx={{ borderRadius: 999, px: 3.5, fontWeight: 700, transition: 'all .2s', '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 12px 28px rgba(212,162,76,0.4)' } }}>
            {user ? 'Tambah kos baru' : 'Daftarkan kos gratis'}
          </Button>
        </Box>
      </Box>
    </Reveal>
  )
}

export default function Home() {
  const { data: cities } = useApi('properties/cities.php')
  const { data: facilities } = useApi('facilities.php')

  return (
    <Box sx={{ bgcolor: 'background.default' }}>
      <Hero cities={cities} />
      <Categories facilities={facilities} />
      <Container maxWidth="xl" sx={{ pb: 10 }}>
        <KosRow eyebrow="Terbaru" title="Baru ditambahkan" subtitle="Kos terbaru dari para pemilik" params={{ sort: 'terbaru' }} />
        <Cities cities={cities} />
        <KosRow eyebrow="Favorit penyewa" title="Paling disukai" subtitle="Rating tertinggi dari ulasan penyewa" params={{ sort: 'rating' }} onlyRated />
        <HowItWorks />
        <KosRow eyebrow="Hemat" title="Ramah di kantong" subtitle="Mulai dari harga termurah" params={{ sort: 'termurah' }} />
        <OwnerCta />
      </Container>
    </Box>
  )
}
