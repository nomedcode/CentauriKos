import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Box, Button, Chip, Container, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import { useApi } from '../api'
import KosCard from '../components/KosCard'
import { Empty, gridCols, Loading } from '../components/Common'

function Section({ title, params }) {
  const { data, loading } = useApi('properties/search.php', params)
  return (
    <Box sx={{ mt: 5 }}>
      <Typography variant="h6" sx={{ mb: 2 }}>{title}</Typography>
      {loading ? <Loading /> : data?.items.length ? (
        <Box sx={gridCols(1, 2, 3, 4)}>{data.items.map((k) => <KosCard key={k.id} kos={k} />)}</Box>
      ) : <Empty icon="apartment" text="Belum ada kos" />}
    </Box>
  )
}

export default function Home() {
  const navigate = useNavigate()
  const { data: cities } = useApi('properties/cities.php')
  const [q, setQ] = useState('')
  const [city, setCity] = useState('')

  const search = (e) => {
    e.preventDefault()
    navigate('/search?' + new URLSearchParams(Object.entries({ q, city }).filter(([, v]) => v)))
  }

  return (
    <Container sx={{ py: 4 }}>
      <Paper variant="outlined" sx={{ p: { xs: 3, md: 6 } }}>
        <Typography variant="h4" sx={{ mb: 1 }}>Temukan kos yang pas untukmu</Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>Cari, bandingkan, ajukan sewa, dan bayar dengan QRIS. Semua dalam satu tempat.</Typography>
        <Stack component="form" onSubmit={search} direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
          <TextField placeholder="Nama kos, alamat, atau daerah" value={q} onChange={(e) => setQ(e.target.value)} />
          <TextField select label="Kota" value={city} onChange={(e) => setCity(e.target.value)} sx={{ minWidth: { md: 220 } }}>
            <MenuItem value="">Semua kota</MenuItem>
            {(cities || []).map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
          </TextField>
          <Button type="submit" variant="contained" startIcon={<SearchIcon />} sx={{ px: 4, flexShrink: 0 }}>Cari</Button>
        </Stack>
        {cities?.length > 0 && (
          <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: 'wrap', rowGap: 1 }}>
            {cities.slice(0, 8).map((c) => <Chip key={c} label={c} variant="outlined" onClick={() => navigate('/search?city=' + encodeURIComponent(c))} />)}
          </Stack>
        )}
      </Paper>
      <Section title="Kos Terbaru" params={{ sort: 'terbaru', limit: 8 }} />
      <Section title="Rating Tertinggi" params={{ sort: 'rating', limit: 4 }} />
    </Container>
  )
}
