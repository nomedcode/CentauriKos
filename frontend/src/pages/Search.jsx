import { useEffect, useRef, useState } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { Badge, Box, Button, ButtonBase, Chip, Container, Drawer, Fab, Icon, InputAdornment, InputBase, MenuItem, Skeleton, Stack, Switch, TextField, Typography, Zoom } from '@mui/material'
import { NAVY } from '../theme'
import TuneIcon from '@mui/icons-material/Tune'
import SearchIcon from '@mui/icons-material/Search'
import CloseIcon from '@mui/icons-material/Close'
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp'
import { api, KOS_TYPES, shortRupiah, useApi } from '../api'
import KosCard from '../components/KosCard'
import Constellation from '../components/Constellation'
import NightSky from '../components/NightSky'
import { ErrorBox } from '../components/Common'
import { KosCardSkeleton } from '../components/Skeletons'

const SORTS = { terbaru: 'Terbaru', termurah: 'Harga terendah', termahal: 'Harga tertinggi', rating: 'Rating tertinggi' }
const PRICES = [['', '1000000', '< Rp1 jt'], ['1000000', '1500000', 'Rp1–1,5 jt'], ['1500000', '2000000', 'Rp1,5–2 jt'], ['2000000', '', '> Rp2 jt']]
const NAVBAR = 48
const PAGE_SIZE = 12
const GOLD = '#d4a24c'
const SOFT_SHADOW = '0 1px 2px rgba(28,37,65,0.04), 0 8px 24px rgba(28,37,65,0.06)'
const GRID = { display: 'grid', gap: 3, gridTemplateColumns: 'repeat(auto-fill, minmax(min(260px, 100%), 1fr))' }

function FilterSection({ title, hint, children }) {
  return (
    <Box sx={{ py: 2.5, '&:first-of-type': { pt: 0.5 }, '& + &': { borderTop: 1, borderColor: 'divider' } }}>
      <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', mb: 1.5 }}>
        <Typography sx={{ fontWeight: 700, fontSize: 15 }}>{title}</Typography>
        {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
      </Stack>
      {children}
    </Box>
  )
}

// Soft chip: no heavy outline, gentle fill, solid when selected.
function Pill({ on, onClick, icon, children }) {
  return (
    <ButtonBase onClick={onClick} sx={{
      gap: 0.6, px: 1.4, py: 0.7, borderRadius: 999, fontSize: 13, fontWeight: 500, transition: 'all .18s',
      bgcolor: on ? 'primary.main' : 'rgba(var(--mui-palette-primary-mainChannel) / 0.05)', color: on ? 'primary.contrastText' : 'text.primary',
      '&:hover': { bgcolor: on ? 'primary.dark' : 'rgba(var(--mui-palette-primary-mainChannel) / 0.1)' },
    }}>
      {icon && <Icon sx={{ fontSize: 16, color: on ? GOLD : 'text.secondary' }}>{icon}</Icon>}
      {children}
    </ButtonBase>
  )
}

function Segmented({ value, options, onChange }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${options.length}, 1fr)`, p: '3px', borderRadius: 3, bgcolor: 'rgba(var(--mui-palette-primary-mainChannel) / 0.06)' }}>
      {options.map(([v, label]) => {
        const on = value === v
        return (
          <ButtonBase key={v} onClick={() => onChange(v)} sx={{
            py: 0.85, px: 0.25, borderRadius: 2.5, fontSize: 13, fontWeight: on ? 700 : 500, whiteSpace: 'nowrap', transition: 'all .2s',
            bgcolor: on ? 'background.paper' : 'transparent', color: on ? 'primary.main' : 'text.secondary', boxShadow: on ? '0 1px 4px rgba(28,37,65,0.14)' : 'none',
            '&:hover': { color: 'primary.main' },
          }}>{label}</ButtonBase>
        )
      })}
    </Box>
  )
}

function PriceTile({ on, onClick, children }) {
  return (
    <ButtonBase onClick={onClick} sx={{
      py: 1.1, borderRadius: 2.5, fontSize: 13, fontWeight: on ? 700 : 500, border: 1, transition: 'all .18s',
      borderColor: on ? 'primary.main' : 'divider', bgcolor: on ? 'rgba(var(--mui-palette-primary-mainChannel) / 0.05)' : 'background.paper', color: on ? 'primary.main' : 'text.primary',
      boxShadow: on ? 'inset 0 0 0 1px #1c2541' : 'none', '&:hover': { borderColor: on ? 'primary.main' : 'grey.400' },
    }}>{children}</ButtonBase>
  )
}

const priceInput = {
  '& .MuiOutlinedInput-root': { borderRadius: 2.5, bgcolor: 'background.paper', fontSize: 14 },
  '& input[type=number]': { MozAppearance: 'textfield' },
  '& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button': { WebkitAppearance: 'none', margin: 0 },
}

function EmptyState({ onReset }) {
  return (
    <Box sx={{ textAlign: 'center', py: { xs: 6, md: 10 }, px: 3, borderRadius: 5, bgcolor: 'background.paper', boxShadow: SOFT_SHADOW, animation: 'fadeUp .5s ease both' }}>
      <Box sx={{ width: 180, mx: 'auto', mb: 2, p: 2, borderRadius: 4, bgcolor: 'night.main' }}>
        <Constellation labels={false} dust={false} />
      </Box>
      <Typography sx={{ fontWeight: 700, fontSize: 20, mb: 0.5 }}>Belum ada kos yang cocok</Typography>
      <Typography color="text.secondary" sx={{ mb: 3, maxWidth: 380, mx: 'auto' }}>Coba longgarkan filter, misalnya naikkan budget atau pilih kota lain.</Typography>
      <Button onClick={onReset} variant="contained" sx={{ borderRadius: 999, px: 3, fontWeight: 600 }}>Reset semua filter</Button>
    </Box>
  )
}

export default function Search() {
  const [params, setParams] = useSearchParams()
  const filters = Object.fromEntries(params)
  delete filters.page
  const key = new URLSearchParams(filters).toString()
  const { data: cities } = useApi('properties/cities.php')
  const { data: facilities } = useApi('facilities.php')
  const [cursor, setCursor] = useState({ key, page: 1 })
  const page = cursor.key === key ? cursor.page : 1
  const [result, setResult] = useState({ key: null, items: [], total: 0, pages: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [showTop, setShowTop] = useState(false)
  const [showAllFac, setShowAllFac] = useState(false)
  const sentinel = useRef(null)
  const hasMore = result.key === key && page < result.pages

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    api('properties/search.php', { params: { ...Object.fromEntries(new URLSearchParams(key)), page, limit: PAGE_SIZE } })
      .then((d) => {
        if (cancelled) return
        setResult((prev) => ({ key, items: page === 1 ? d.items : [...prev.items, ...d.items], total: d.total, pages: d.pages }))
      })
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [key, page])

  useEffect(() => {
    const el = sentinel.current
    if (!el || loading || !hasMore) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setCursor({ key, page: page + 1 })
    }, { rootMargin: '600px' })
    observer.observe(el)
    return () => observer.disconnect()
  }, [loading, hasMore, key, page])

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 900)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const fresh = result.key === key
  const selected = (filters.facilities || '').split(',').filter(Boolean)

  // Filter tweaks replace the history entry, so the browser's back button leaves the search page
  // instead of stepping back through every filter click.
  const setMany = (obj) => {
    const next = { ...filters, ...obj }
    setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v !== '' && v != null)), { replace: true })
  }
  const set = (name, value) => setMany({ [name]: value })
  const toggleFacility = (id) => {
    const s = String(id)
    set('facilities', (selected.includes(s) ? selected.filter((x) => x !== s) : [...selected, s]).join(','))
  }
  const reset = () => setParams({}, { replace: true })

  // Active filter chips (everything except sort).
  const chips = []
  if (filters.q) chips.push([`“${filters.q}”`, () => set('q', '')])
  if (filters.city) chips.push([filters.city, () => set('city', '')])
  if (filters.type) chips.push([`Kos ${KOS_TYPES[filters.type]}`, () => set('type', '')])
  if (filters.min_price || filters.max_price) {
    const label = filters.min_price && filters.max_price ? `${shortRupiah(+filters.min_price)}–${shortRupiah(+filters.max_price)}`
      : filters.max_price ? `≤ ${shortRupiah(+filters.max_price)}` : `≥ ${shortRupiah(+filters.min_price)}`
    chips.push([label, () => setMany({ min_price: '', max_price: '' })])
  }
  if (filters.available === '1') chips.push(['Masih tersedia', () => set('available', '')])
  selected.forEach((id) => {
    const f = (facilities || []).find((x) => String(x.id) === id)
    if (f) chips.push([f.name, () => toggleFacility(id)])
  })

  const title = filters.city ? `Kos di ${filters.city}` : filters.type ? `Kos ${KOS_TYPES[filters.type]}` : filters.q ? `Hasil untuk “${filters.q}”` : 'Temukan kos untukmu'

  const facilityList = facilities || []
  const shownFacilities = showAllFac ? facilityList : facilityList.filter((f, i) => i < 8 || selected.includes(String(f.id)))
  const priceKey = `${filters.min_price || ''}-${filters.max_price || ''}`

  const panel = (
    <Box>
      <FilterSection title="Tipe kos">
        <Segmented value={filters.type || ''} onChange={(v) => set('type', v)} options={[['', 'Semua'], ...Object.entries(KOS_TYPES)]} />
      </FilterSection>
      <FilterSection title="Kota">
        <TextField select value={filters.city || ''} onChange={(e) => set('city', e.target.value)} slotProps={{ select: { displayEmpty: true } }}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5, fontSize: 14 } }}>
          <MenuItem value="">Semua kota</MenuItem>
          {(cities || []).map((c) => <MenuItem key={c.city} value={c.city}>{c.city} <Typography component="span" color="text.secondary" sx={{ ml: 0.75, fontSize: 13 }}>· {c.count} kos</Typography></MenuItem>)}
        </TextField>
      </FilterSection>
      <FilterSection title="Budget per bulan">
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, mb: 1.5 }}>
          {PRICES.map(([min, max, label]) => {
            const on = priceKey === `${min}-${max}`
            return <PriceTile key={label} on={on} onClick={() => setMany(on ? { min_price: '', max_price: '' } : { min_price: min, max_price: max })}>{label}</PriceTile>
          })}
        </Box>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <TextField placeholder="Min" type="number" defaultValue={filters.min_price || ''} key={'min' + priceKey} sx={priceInput}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Rp</Typography></InputAdornment> } }}
            onBlur={(e) => e.target.value !== (filters.min_price || '') && set('min_price', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} />
          <Box sx={{ width: 10, height: '1px', bgcolor: 'text.secondary', flexShrink: 0 }} />
          <TextField placeholder="Maks" type="number" defaultValue={filters.max_price || ''} key={'max' + priceKey} sx={priceInput}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Rp</Typography></InputAdornment> } }}
            onBlur={(e) => e.target.value !== (filters.max_price || '') && set('max_price', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} />
        </Stack>
      </FilterSection>
      <FilterSection title="Ketersediaan">
        <Stack component="label" direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
          <Box>
            <Typography sx={{ fontSize: 14, fontWeight: 500 }}>Hanya yang masih ada kamar</Typography>
            <Typography variant="caption" color="text.secondary">Kos yang penuh disembunyikan</Typography>
          </Box>
          <Switch checked={filters.available === '1'} onChange={(e) => set('available', e.target.checked ? '1' : '')} color="secondary" />
        </Stack>
      </FilterSection>
      <FilterSection title="Fasilitas" hint={selected.length ? `${selected.length} dipilih` : null}>
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
          {shownFacilities.map((f) => (
            <Pill key={f.id} on={selected.includes(String(f.id))} onClick={() => toggleFacility(f.id)} icon={f.icon}>{f.name}</Pill>
          ))}
        </Stack>
        {facilityList.length > 8 && (
          <Button size="small" color="inherit" onClick={() => setShowAllFac(!showAllFac)} endIcon={<Icon sx={{ transition: 'transform .2s', transform: showAllFac ? 'rotate(180deg)' : 'none' }}>expand_more</Icon>}
            sx={{ mt: 1.25, px: 0.5, fontWeight: 600, color: 'text.secondary', '&:hover': { color: 'primary.main', bgcolor: 'transparent' } }}>
            {showAllFac ? 'Tampilkan lebih sedikit' : `Lihat semua ${facilityList.length} fasilitas`}
          </Button>
        )}
      </FilterSection>
    </Box>
  )

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh', pb: 8 }}>
      {/* Header */}
      <Box sx={{ position: 'relative', overflow: 'hidden', color: '#fff', bgcolor: 'night.main' }}>
        <NightSky />
        <Box sx={{ position: 'absolute', right: { md: '4%', lg: '8%' }, top: -10, width: 300, display: { xs: 'none', md: 'block' }, opacity: 0.85 }}>
          <Constellation labels={false} />
        </Box>
        <Container maxWidth="xl" sx={{ position: 'relative', py: { xs: 4, md: 5.5 } }}>
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5, mb: 2 }}>
            <ButtonBase component={RouterLink} to="/" aria-label="Kembali ke beranda" sx={{
              gap: 0.75, pl: 1, pr: 1.75, py: 0.6, borderRadius: 999, color: '#fff', fontSize: 13, fontWeight: 600,
              bgcolor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', transition: 'background-color .2s, border-color .2s',
              '& .MuiIcon-root': { fontSize: 18, transition: 'transform .2s' },
              '&:hover, &.Mui-focusVisible': { bgcolor: 'rgba(255,255,255,0.18)', borderColor: 'rgba(255,255,255,0.35)', '& .MuiIcon-root': { transform: 'translateX(-3px)' } },
            }}>
              <Icon>arrow_back</Icon>Beranda
            </ButtonBase>
            <Typography sx={{ color: GOLD, fontWeight: 700, fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase' }}>✦ Pencarian</Typography>
          </Stack>
          <Typography component="h1" sx={{ fontSize: { xs: 26, md: 36 }, fontWeight: 800, letterSpacing: '-0.025em', mb: 0.5, animation: 'fadeUp .5s ease both' }}>{title}</Typography>
          <Typography sx={{ color: 'rgba(255,255,255,0.7)', mb: 3, minHeight: 24 }}>
            {fresh ? `${result.total} kos ditemukan${filters.sort ? ` · diurutkan ${SORTS[filters.sort]?.toLowerCase()}` : ''}` : <Skeleton width={140} sx={{ bgcolor: 'rgba(255,255,255,0.15)' }} />}
          </Typography>
          <Box component="form" onSubmit={(e) => { e.preventDefault(); set('q', new FormData(e.currentTarget).get('q').trim()) }} sx={{
            display: 'flex', alignItems: 'center', gap: 1, maxWidth: 620, p: 0.75, pl: 2, borderRadius: 999,
            bgcolor: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(20px) saturate(180%)', border: '1px solid rgba(255,255,255,0.22)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.25)',
            transition: 'background-color .2s', '&:focus-within': { bgcolor: 'rgba(255,255,255,0.18)' },
          }}>
            <SearchIcon sx={{ color: GOLD }} />
            <InputBase name="q" key={filters.q || ''} defaultValue={filters.q || ''} placeholder="Cari nama kos, jalan, atau daerah..." sx={{ flex: 1, color: '#fff', fontSize: 15, '& input::placeholder': { color: 'rgba(255,255,255,0.6)', opacity: 1 } }} />
            <Button type="submit" sx={{ borderRadius: 999, px: 2.5, bgcolor: '#fff', color: NAVY, fontWeight: 700, '&:hover': { bgcolor: '#fff', boxShadow: '0 6px 16px rgba(0,0,0,0.25)' } }}>Cari</Button>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ mt: 3 }}>
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '290px 1fr' }, alignItems: 'start' }}>
          {/* Desktop filter card */}
          <Box component="aside" sx={{
            display: { xs: 'none', md: 'flex' }, flexDirection: 'column', position: 'sticky', top: NAVBAR + 16, maxHeight: `calc(100vh - ${NAVBAR + 32}px)`,
            borderRadius: 5, bgcolor: 'background.paper', boxShadow: SOFT_SHADOW, overflow: 'hidden',
          }}>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', px: 2.75, pt: 2.5, pb: 1.5 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Box sx={{ width: 30, height: 30, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: 'rgba(212,162,76,0.15)', color: 'secondary.dark' }}><TuneIcon sx={{ fontSize: 18 }} /></Box>
                <Typography sx={{ fontWeight: 800, fontSize: 17 }}>Filter</Typography>
                {chips.length > 0 && <Box sx={{ px: 0.9, borderRadius: 99, bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: 12, fontWeight: 700, lineHeight: '20px' }}>{chips.length}</Box>}
              </Stack>
              {chips.length > 0 && <Button size="small" onClick={reset} sx={{ fontWeight: 600, color: 'text.secondary' }}>Reset</Button>}
            </Stack>
            {/* Scrolls without a visible bar; edges fade so content feels continuous. */}
            <Box sx={{
              px: 2.75, pb: 2, minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' },
              maskImage: 'linear-gradient(180deg, transparent 0, #000 12px, #000 calc(100% - 28px), transparent 100%)',
            }}>
              {panel}
            </Box>
          </Box>

          <Box component="main" sx={{ minWidth: 0 }}>
            {/* Toolbar */}
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5, mb: 2, flexWrap: 'wrap' }}>
              <Button variant="outlined" color="inherit" onClick={() => setMobileOpen(true)} startIcon={<Badge badgeContent={chips.length} color="secondary"><TuneIcon /></Badge>} sx={{ display: { md: 'none' }, borderRadius: 999, borderColor: 'divider', bgcolor: 'background.paper', fontWeight: 600 }}>Filter</Button>
              <Stack direction="row" sx={{ flex: { xs: '1 1 100%', md: 1 }, order: { xs: 3, md: 0 }, gap: 1, flexWrap: 'wrap', minWidth: 0, '&:empty': { display: 'none' } }}>
                {chips.map(([label, remove]) => (
                  <Chip key={label} label={label} onDelete={remove} deleteIcon={<CloseIcon />} sx={{ fontWeight: 600, bgcolor: 'background.paper', boxShadow: SOFT_SHADOW, animation: 'fadeUp .3s ease both', '& .MuiChip-deleteIcon': { fontSize: 16 } }} />
                ))}
                {chips.length > 1 && <Button size="small" color="inherit" onClick={reset} sx={{ fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 3 }}>Hapus semua</Button>}
              </Stack>
              <TextField select value={filters.sort || 'terbaru'} onChange={(e) => set('sort', e.target.value)} fullWidth={false}
                slotProps={{ input: { startAdornment: <Icon sx={{ fontSize: 18, mr: 1, color: 'text.secondary' }}>swap_vert</Icon> } }}
                sx={{ minWidth: 200, flex: { xs: 1, md: 'none' }, '& .MuiOutlinedInput-root': { borderRadius: 999, bgcolor: 'background.paper' } }}>
                {Object.entries(SORTS).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
              </TextField>
            </Stack>

            <ErrorBox message={error} />
            {!fresh || (loading && page === 1) ? (
              <Box sx={GRID}>{Array.from({ length: 8 }, (_, i) => <KosCardSkeleton key={i} />)}</Box>
            ) : result.items.length ? (
              <>
                <Box sx={GRID}>
                  {result.items.map((k, i) => (
                    <Box key={k.id} sx={{ animation: `fadeUp .5s cubic-bezier(.2,.7,.2,1) ${(i % PAGE_SIZE) * 50}ms both` }}><KosCard kos={k} /></Box>
                  ))}
                  {loading && Array.from({ length: Math.min(PAGE_SIZE, result.total - result.items.length) }, (_, i) => <KosCardSkeleton key={`s${i}`} />)}
                </Box>
                <Box ref={sentinel} sx={{ display: 'flex', justifyContent: 'center', py: 4, color: 'text.secondary' }}>
                  {!loading && !hasMore && result.items.length > 0 && (
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <Box component="span" sx={{ color: GOLD }}>✦</Box>
                      <Typography variant="body2">Kamu sudah melihat semua {result.total} kos</Typography>
                      <Box component="span" sx={{ color: GOLD }}>✦</Box>
                    </Stack>
                  )}
                </Box>
              </>
            ) : <EmptyState onReset={reset} />}
          </Box>
        </Box>
      </Container>

      {/* Mobile bottom-sheet filters */}
      <Drawer anchor="bottom" open={mobileOpen} onClose={() => setMobileOpen(false)} sx={{ display: { md: 'none' } }}
        slotProps={{ paper: { sx: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '88vh' } } }}>
        <Box sx={{ width: 40, height: 4, borderRadius: 99, bgcolor: 'grey.300', mx: 'auto', mt: 1.5 }} />
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', px: 2.5, pt: 1.5, pb: 1 }}>
          <Typography sx={{ fontWeight: 800, fontSize: 18 }}>Filter</Typography>
          {chips.length > 0 && <Button size="small" onClick={reset} sx={{ fontWeight: 600 }}>Reset</Button>}
        </Stack>
        <Box sx={{ px: 2.5, pb: 2, overflowY: 'auto' }}>{panel}</Box>
        <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
          <Button fullWidth variant="contained" size="large" onClick={() => setMobileOpen(false)} sx={{ borderRadius: 999, fontWeight: 700 }}>
            Tampilkan {fresh ? result.total : ''} kos
          </Button>
        </Box>
      </Drawer>

      <Zoom in={showTop}>
        <Fab size="medium" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Kembali ke atas" sx={{ position: 'fixed', right: 24, bottom: 24, bgcolor: 'primary.main', color: '#fff', '&:hover': { bgcolor: 'primary.dark' } }}>
          <KeyboardArrowUpIcon />
        </Fab>
      </Zoom>
    </Box>
  )
}
