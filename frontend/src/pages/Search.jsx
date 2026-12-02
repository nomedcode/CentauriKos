import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Badge, Box, Button, Checkbox, Chip, Drawer, FormControlLabel, MenuItem, Pagination, Stack, TextField, Typography } from '@mui/material'
import TuneIcon from '@mui/icons-material/Tune'
import CheckIcon from '@mui/icons-material/Check'
import { KOS_TYPES, useApi } from '../api'
import KosCard from '../components/KosCard'
import { Empty, ErrorBox, kosGrid, Loading } from '../components/Common'

const SORTS = { terbaru: 'Terbaru', termurah: 'Harga terendah', termahal: 'Harga tertinggi', rating: 'Rating tertinggi' }
const SIDEBAR = 300
const NAVBAR = 48

export default function Search() {
  const [params, setParams] = useSearchParams()
  const filters = Object.fromEntries(params)
  const { data: cities } = useApi('properties/cities.php')
  const { data: facilities } = useApi('facilities.php')
  const { data, loading, error } = useApi('properties/search.php', { ...filters, limit: 12 })
  const selected = (filters.facilities || '').split(',').filter(Boolean)
  const [mobileOpen, setMobileOpen] = useState(false)
  const activeCount = Object.keys(filters).filter((k) => !['sort', 'page'].includes(k)).length

  const set = (key, value) => {
    const next = { ...filters, [key]: value }
    if (key !== 'page') delete next.page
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
        <Typography variant="body2" color="text.secondary">{data ? `${data.total} kos ditemukan` : 'Memuat...'}</Typography>
      </Box>
      <TextField select label="Urutkan" value={filters.sort || 'terbaru'} onChange={(e) => set('sort', e.target.value)}>
        {Object.entries(SORTS).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
      </TextField>
      <TextField label="Kata kunci" defaultValue={filters.q || ''} key={filters.q || ''} onKeyDown={(e) => e.key === 'Enter' && set('q', e.target.value)} onBlur={(e) => e.target.value !== (filters.q || '') && set('q', e.target.value)} />
      <TextField select label="Kota" value={filters.city || ''} onChange={(e) => set('city', e.target.value)}>
        <MenuItem value="">Semua kota</MenuItem>
        {(cities || []).map((c) => <MenuItem key={c.city} value={c.city}>{c.city}</MenuItem>)}
      </TextField>
      <TextField select label="Tipe kos" value={filters.type || ''} onChange={(e) => set('type', e.target.value)}>
        <MenuItem value="">Semua tipe</MenuItem>
        {Object.entries(KOS_TYPES).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
      </TextField>
      <Stack direction="row" spacing={1}>
        <TextField label="Harga min" type="number" defaultValue={filters.min_price || ''} key={'min' + (filters.min_price || '')} onBlur={(e) => e.target.value !== (filters.min_price || '') && set('min_price', e.target.value)} />
        <TextField label="Harga maks" type="number" defaultValue={filters.max_price || ''} key={'max' + (filters.max_price || '')} onBlur={(e) => e.target.value !== (filters.max_price || '') && set('max_price', e.target.value)} />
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
    <Box>
      <Box component="aside" sx={{ display: { xs: 'none', md: 'block' }, position: 'fixed', top: NAVBAR, bottom: 0, left: 0, width: SIDEBAR, overflowY: 'auto', bgcolor: 'background.paper', borderRight: 1, borderColor: 'divider' }}>
        {panel}
      </Box>
      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} sx={{ display: { md: 'none' } }} slotProps={{ paper: { sx: { width: SIDEBAR } } }}>
        {panel}
      </Drawer>
      <Box component="main" sx={{ ml: { md: `${SIDEBAR}px` }, px: { xs: 2, sm: 3 }, py: 3 }}>
        <Stack direction="row" sx={{ mb: 2, alignItems: 'center', gap: 2, display: { md: 'none' } }}>
          <Button variant="outlined" startIcon={<Badge badgeContent={activeCount} color="primary"><TuneIcon /></Badge>} onClick={() => setMobileOpen(true)}>Filter</Button>
          <Typography color="text.secondary">{data ? `${data.total} kos ditemukan` : ''}</Typography>
        </Stack>
        <ErrorBox message={error} />
        {loading ? <Loading /> : data?.items.length ? (
          <>
            <Box sx={kosGrid}>{data.items.map((k) => <KosCard key={k.id} kos={k} />)}</Box>
            {data.pages > 1 && <Pagination sx={{ mt: 3, display: 'flex', justifyContent: 'center' }} count={data.pages} page={data.page} onChange={(_, p) => set('page', String(p))} />}
          </>
        ) : <Empty icon="search_off" text="Tidak ada kos yang cocok dengan filter" />}
      </Box>
    </Box>
  )
}
