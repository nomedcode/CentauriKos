import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Badge, Box, Button, Checkbox, Chip, Drawer, FormControlLabel, MenuItem, Skeleton, Stack, TextField, Typography } from '@mui/material'
import TuneIcon from '@mui/icons-material/Tune'
import CheckIcon from '@mui/icons-material/Check'
import { KOS_TYPES, useApi, useInfiniteApi } from '../api'
import CityField from '../components/CityField'
import KosCard from '../components/KosCard'
import { Empty, ErrorBox, kosGrid } from '../components/Common'
import { KosCardSkeleton, KosGridSkeleton } from '../components/Skeletons'

const SORTS = { terbaru: 'Terbaru', termurah: 'Harga terendah', termahal: 'Harga tertinggi', rating: 'Rating tertinggi' }
const SIDEBAR = 300
const NAVBAR = 48
const PAGE_SIZE = 12

export default function Search() {
  const [params, setParams] = useSearchParams()
  const filters = Object.fromEntries(params)
  delete filters.page
  const { data: facilities } = useApi('facilities')
  const result = useInfiniteApi('properties/search', filters, PAGE_SIZE)
  const fresh = !result.initialLoading
  const selected = (filters.facilities || '').split(',').filter(Boolean)
  const [mobileOpen, setMobileOpen] = useState(false)
  const activeCount = Object.keys(filters).filter((k) => !['sort', 'page'].includes(k)).length

  const set = (name, value) => {
    const next = { ...filters, [name]: value }
    setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v !== '' && v != null)))
  }
  const toggleFacility = (id) => {
    const s = String(id)
    set('facilities', (selected.includes(s) ? selected.filter((x) => x !== s) : [...selected, s]).join(','))
  }

  const panel = (
    <Stack spacing={2} sx={{ p: 2.5 }}>
      <Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>Filter</Typography>
        <Typography variant="body2" color="text.secondary">{fresh ? `${result.total} kos ditemukan` : <Skeleton width={110} />}</Typography>
      </Box>
      <TextField select label="Urutkan" value={filters.sort || 'terbaru'} onChange={(e) => set('sort', e.target.value)}>
        {Object.entries(SORTS).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
      </TextField>
      <TextField label="Kata kunci" defaultValue={filters.q || ''} key={filters.q || ''} onKeyDown={(e) => e.key === 'Enter' && set('q', e.target.value)} onBlur={(e) => e.target.value !== (filters.q || '') && set('q', e.target.value)} />
      <CityField label="Kota" value={filters.city || ''} onChange={(city) => set('city', city)} />
      <TextField select label="Tipe kos" value={filters.type || ''} onChange={(e) => set('type', e.target.value)}>
        <MenuItem value="">Semua tipe</MenuItem>
        {Object.entries(KOS_TYPES).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
      </TextField>
      <Stack direction="row" spacing={1}>
        <TextField label="Harga min" type="number" defaultValue={filters.minPrice || ''} key={'min' + (filters.minPrice || '')} onBlur={(e) => e.target.value !== (filters.minPrice || '') && set('minPrice', e.target.value)} />
        <TextField label="Harga maks" type="number" defaultValue={filters.maxPrice || ''} key={'max' + (filters.maxPrice || '')} onBlur={(e) => e.target.value !== (filters.maxPrice || '') && set('maxPrice', e.target.value)} />
      </Stack>
      <FormControlLabel control={<Checkbox checked={filters.available === '1'} onChange={(e) => set('available', e.target.checked ? '1' : '')} />} label="Hanya yang masih tersedia" />
      <Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Fasilitas</Typography>
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
          {(facilities || []).map((f) => {
            const on = selected.includes(String(f.id))
            return <Chip key={f.id} label={f.name} size="small" icon={on ? <CheckIcon /> : undefined} onClick={() => toggleFacility(f.id)} color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'} />
          })}
        </Stack>
      </Box>
      <Button onClick={() => setParams({})}>Reset filter</Button>
    </Stack>
  )

  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-start' }}>
      <Box component="aside" sx={{ display: { xs: 'none', md: 'block' }, position: 'sticky', top: NAVBAR, height: `calc(100vh - ${NAVBAR}px)`, width: SIDEBAR, flexShrink: 0, overflowY: 'auto', bgcolor: 'background.paper', borderRight: 1, borderColor: 'divider' }}>
        {panel}
      </Box>
      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} sx={{ display: { md: 'none' } }} slotProps={{ paper: { sx: { width: SIDEBAR } } }}>
        {panel}
      </Drawer>
      <Box component="main" sx={{ flex: 1, minWidth: 0, px: { xs: 2, sm: 3 }, py: 3 }}>
        <Stack direction="row" sx={{ mb: 2, alignItems: 'center', gap: 2, display: { md: 'none' } }}>
          <Button variant="outlined" startIcon={<Badge badgeContent={activeCount} color="primary"><TuneIcon /></Badge>} onClick={() => setMobileOpen(true)}>Filter</Button>
          <Typography color="text.secondary">{fresh ? `${result.total} kos ditemukan` : ''}</Typography>
        </Stack>
        <ErrorBox message={result.error} />
        {result.initialLoading ? <KosGridSkeleton count={PAGE_SIZE} /> : result.items.length ? (
          <>
            <Box sx={kosGrid}>
              {result.items.map((k) => <KosCard key={k.id} kos={k} />)}
              {result.loading && Array.from({ length: Math.min(PAGE_SIZE, result.total - result.items.length) }, (_, i) => <KosCardSkeleton key={i} />)}
            </Box>
            <Box ref={result.sentinelRef} sx={{ display: 'flex', justifyContent: 'center', py: 3, color: 'text.secondary' }}>
              {!result.loading && !result.hasMore && result.pages > 1 && <Typography variant="body2">Semua kos sudah ditampilkan</Typography>}
            </Box>
          </>
        ) : <Empty icon="search_off" text="Tidak ada kos yang cocok dengan filter" />}
      </Box>
    </Box>
  )
}
