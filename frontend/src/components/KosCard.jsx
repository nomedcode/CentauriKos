import { Link as RouterLink } from 'react-router-dom'
import { Box, Card, CardActionArea, CardContent, CardMedia, Chip, Icon, Stack, Typography } from '@mui/material'
import StarIcon from '@mui/icons-material/Star'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import { KOS_TYPES, rupiah } from '../api'

export function Photo({ src, height = 180, alt = '' }) {
  if (src) return <CardMedia component="img" image={src} alt={alt} sx={{ height, objectFit: 'cover' }} />
  return (
    <Box sx={{ height, bgcolor: 'grey.200', display: 'grid', placeItems: 'center', color: 'grey.500' }}>
      <Icon sx={{ fontSize: 48 }}>apartment</Icon>
    </Box>
  )
}

export default function KosCard({ kos }) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardActionArea component={RouterLink} to={`/properties/${kos.id}`} sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
        <Photo src={kos.cover} alt={kos.name} />
        <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Chip size="small" label={KOS_TYPES[kos.type]} variant="outlined" />
            {kos.rating ? (
              <Stack direction="row" sx={{ alignItems: 'center' }}>
                <StarIcon sx={{ fontSize: 16, color: '#f9a825' }} />
                <Typography variant="body2">{kos.rating} ({kos.review_count})</Typography>
              </Stack>
            ) : null}
            {kos.available_units === 0 && <Chip size="small" label="Penuh" color="error" variant="outlined" />}
          </Stack>
          <Typography variant="subtitle1" sx={{ fontWeight: 500 }} noWrap>{kos.name}</Typography>
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color: 'text.secondary' }}>
            <PlaceOutlinedIcon sx={{ fontSize: 16 }} />
            <Typography variant="body2" noWrap>{[kos.district, kos.city].filter(Boolean).join(', ')}</Typography>
          </Stack>
          {kos.facilities?.length > 0 && (
            <Typography variant="caption" color="text.secondary" noWrap>{kos.facilities.map((f) => f.name).join(' · ')}</Typography>
          )}
          <Box sx={{ mt: 'auto', pt: 1 }}>
            <Typography variant="caption" color="text.secondary">Mulai dari</Typography>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{rupiah(kos.min_price)}<Typography component="span" variant="body2" color="text.secondary"> / bulan</Typography></Typography>
          </Box>
        </CardContent>
      </CardActionArea>
    </Card>
  )
}
