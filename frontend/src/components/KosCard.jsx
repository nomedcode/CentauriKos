import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { Box, Card, CardActionArea, CardContent, CardMedia, Chip, Icon, IconButton, Stack, Typography } from '@mui/material'
import StarIcon from '@mui/icons-material/Star'
import FavoriteIcon from '@mui/icons-material/Favorite'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'
import { KOS_TYPES, post, rupiah } from '../api'
import { useAuth } from '../auth'
import { useToast } from './Toast'

export function Photo({ src, height = 180, alt = '' }) {
  if (src) return <CardMedia component="img" image={src} alt={alt} sx={{ height, objectFit: 'cover' }} />
  return (
    <Box sx={{ height, bgcolor: 'grey.200', display: 'grid', placeItems: 'center', color: 'grey.500' }}>
      <Icon sx={{ fontSize: 48 }}>apartment</Icon>
    </Box>
  )
}

function FavoriteButton({ kos }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [on, setOn] = useState(!!kos.is_favorite)
  if (user && user.role !== 'seeker') return null

  const toggle = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!user) return navigate('/login', { state: { from: `/properties/${kos.id}` } })
    try {
      setOn((await post('favorites/toggle.php', { kos_id: kos.id })).is_favorite)
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
    <IconButton onClick={toggle} size="small" aria-label="favorit" sx={{ position: 'absolute', top: 6, right: 6, bgcolor: 'rgba(255,255,255,0.9)', '&:hover': { bgcolor: '#fff' } }}>
      {on ? <FavoriteIcon fontSize="small" sx={{ color: '#e53935' }} /> : <FavoriteBorderIcon fontSize="small" />}
    </IconButton>
  )
}

export default function KosCard({ kos }) {
  return (
    <Card sx={{ height: '100%', transition: 'box-shadow .2s', '&:hover': { boxShadow: '0 4px 14px rgba(0,0,0,0.08)' }, '&:hover img': { transform: 'scale(1.04)' } }}>
      <CardActionArea component={RouterLink} to={`/properties/${kos.id}`} sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }}>
      <Box sx={{ position: 'relative', aspectRatio: '4 / 3', overflow: 'hidden', bgcolor: 'grey.200' }}>
        {kos.cover ? (
          <Box component="img" src={kos.cover} alt={kos.name} sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform .3s' }} />
        ) : (
          <Box sx={{ height: '100%', display: 'grid', placeItems: 'center', color: 'grey.500' }}><Icon sx={{ fontSize: 56 }}>apartment</Icon></Box>
        )}
        <Stack direction="row" spacing={0.5} sx={{ position: 'absolute', top: 8, left: 8 }}>
          <Chip size="small" label={KOS_TYPES[kos.type]} sx={{ bgcolor: 'rgba(255,255,255,0.92)', fontWeight: 600 }} />
          {kos.available_units === 0 && <Chip size="small" label="Penuh" sx={{ bgcolor: 'rgba(255,255,255,0.92)', color: 'error.main', fontWeight: 600 }} />}
        </Stack>
        <FavoriteButton kos={kos} />
      </Box>
      <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography sx={{ fontWeight: 600 }} noWrap>{kos.name}</Typography>
          {kos.rating ? (
            <Stack direction="row" spacing={0.25} sx={{ alignItems: 'center', flexShrink: 0 }}>
              <StarIcon sx={{ fontSize: 15 }} />
              <Typography variant="body2">{kos.rating.toLocaleString('id-ID')}</Typography>
              <Typography variant="body2" color="text.secondary">({kos.review_count})</Typography>
            </Stack>
          ) : <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>Baru</Typography>}
        </Stack>
        <Typography variant="body2" color="text.secondary" noWrap>{[kos.district, kos.city].filter(Boolean).join(', ')}</Typography>
        {kos.facilities?.length > 0 && (
          <Typography variant="body2" color="text.secondary" noWrap>{kos.facilities.map((f) => f.name).join(' · ')}</Typography>
        )}
        <Typography sx={{ mt: 'auto', pt: 1 }}>
          <Typography component="span" variant="body2" color="text.secondary">mulai </Typography>
          <Typography component="span" sx={{ fontWeight: 700 }}>{rupiah(kos.min_price)}</Typography>
          <Typography component="span" variant="body2" color="text.secondary"> / bulan</Typography>
        </Typography>
      </CardContent>
      </CardActionArea>
    </Card>
  )
}
