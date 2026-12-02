import { useSearchParams } from 'react-router-dom'
import { Box, Button, Checkbox, Chip, Container, FormControlLabel, MenuItem, Pagination, Paper, Stack, TextField, Typography } from '@mui/material'
import { KOS_TYPES, useApi } from '../api'
import KosCard from '../components/KosCard'
import { Empty, ErrorBox, gridCols, Loading } from '../components/Common'

const SORTS = { terbaru: 'Terbaru', termurah: 'Harga terendah', termahal: 'Harga tertinggi', rating: 'Rating tertinggi' }

export default function Search() {
  const [params, setParams] = useSearchParams()
  const filters = Object.fromEntries(params)
  const { data: cities } = useApi('properties/cities.php')
  const { data: facilities } = useApi('facilities.php')
  const { data, loading, error } = useApi('properties/search.php', { ...filters, limit: 12 })
  const selected = (filters.facilities || '').split(',').filter(Boolean)

  const set = (key, value) => {
    const next = { ...filters, [key]: value }
    if (key !== 'page') delete next.page
    setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v !== '' && v != null)))
  }
  const toggleFacility = (id) => {
    const s = String(id)
    set('facilities', (selected.includes(s) ? selected.filter((x) => x !== s) : [...selected, s]).join(','))
  }

  return (
    <Container sx={{ py: 4 }}>
      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '280px 1fr' }, alignItems: 'start' }}>
        <Paper variant="outlined" sx={{ p: 2.5, position: { md: 'sticky' }, top: { md: 72 } }}>
          <Stack spacing={2}>
            <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>Filter</Typography>
            <TextField label="Kata kunci" defaultValue={filters.q || ''} key={filters.q || ''} onKeyDown={(e) => e.key === 'Enter' && set('q', e.target.value)} onBlur={(e) => e.target.value !== (filters.q || '') && set('q', e.target.value)} />
            <TextField select label="Kota" value={filters.city || ''} onChange={(e) => set('city', e.target.value)}>
              <MenuItem value="">Semua kota</MenuItem>
              {(cities || []).map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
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
                {(facilities || []).map((f) => (
                  <Chip key={f.id} label={f.name} size="small" onClick={() => toggleFacility(f.id)} color={selected.includes(String(f.id)) ? 'primary' : 'default'} variant={selected.includes(String(f.id)) ? 'filled' : 'outlined'} />
                ))}
              </Stack>
            </Box>
            <Button onClick={() => setParams({})}>Reset filter</Button>
          </Stack>
        </Paper>
        <Box>
          <Stack direction="row" sx={{ mb: 2, justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
            <Typography color="text.secondary">{data ? `${data.total} kos ditemukan` : ''}</Typography>
            <TextField select label="Urutkan" value={filters.sort || 'terbaru'} onChange={(e) => set('sort', e.target.value)} sx={{ width: 200 }} fullWidth={false}>
              {Object.entries(SORTS).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
            </TextField>
          </Stack>
          <ErrorBox message={error} />
          {loading ? <Loading /> : data?.items.length ? (
            <>
              <Box sx={gridCols(1, 2, 2, 3)}>{data.items.map((k) => <KosCard key={k.id} kos={k} />)}</Box>
              {data.pages > 1 && <Pagination sx={{ mt: 3, display: 'flex', justifyContent: 'center' }} count={data.pages} page={data.page} onChange={(_, p) => set('page', String(p))} />}
            </>
          ) : <Empty icon="search_off" text="Tidak ada kos yang cocok dengan filter" />}
        </Box>
      </Box>
    </Container>
  )
}
