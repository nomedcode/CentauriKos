import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Box, Card, CardActionArea, CardContent, CardMedia, Chip, Icon, IconButton, Stack, Typography } from '@mui/material'
import { NAVY } from '../theme'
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
  const { user, openAuth } = useAuth()
  const toast = useToast()
  const [on, setOn] = useState(!!kos.is_favorite)
  const [bump, setBump] = useState(0)
  if (user && user.role !== 'seeker') return null

  const toggle = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!user) return openAuth('login')
    try {
      const next = (await post('favorites/toggle.php', { kos_id: kos.id })).is_favorite
      setOn(next)
      setBump((n) => n + 1)
      toast(next ? 'Disimpan ke favorit' : 'Dihapus dari favorit')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
    <IconButton onClick={toggle} size="small" aria-label="favorit" sx={{ position: 'absolute', top: 10, right: 10, bgcolor: 'glass.main', boxShadow: '0 2px 8px rgba(0,0,0,0.12)', transition: 'transform .2s', '&:hover': { bgcolor: 'background.paper', transform: 'scale(1.1)' } }}>
      <Box key={bump} sx={{ display: 'flex', animation: bump ? 'pop .45s ease' : 'none' }}>
        {on ? <FavoriteIcon fontSize="small" sx={{ color: '#e53935' }} /> : <FavoriteBorderIcon fontSize="small" />}
      </Box>
    </IconButton>
  )
}

// Opaque enough to read over photos without backdrop blur (dozens of cards would each pay for it).
const glass = { bgcolor: 'glass.main', fontWeight: 700, fontSize: 12 }

export default function KosCard({ kos }) {
  const full = kos.available_units === 0
  const few = !full && kos.available_units > 0 && kos.available_units <= 3
  return (
    <Card sx={{
      height: '100%', borderColor: 'transparent', boxShadow: '0 1px 3px rgba(28,37,65,0.06), 0 0 0 1px rgba(28,37,65,0.05)',
      transition: 'transform .3s cubic-bezier(.2,.7,.2,1), box-shadow .3s',
      '&:hover': { transform: 'translateY(-6px)', boxShadow: '0 22px 44px rgba(28,37,65,0.16)' },
      '&:hover .cover': { transform: 'scale(1.07)' },
      '&:hover .cta': { opacity: 1, transform: 'none' },
    }}>
      <CardActionArea component={RouterLink} to={`/properties/${kos.id}`} sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start', '& .MuiCardActionArea-focusHighlight': { display: 'none' } }}>
      <Box sx={{ position: 'relative', aspectRatio: '4 / 3', overflow: 'hidden', bgcolor: 'grey.200' }}>
        {kos.cover ? (
          <Box className="cover" component="img" src={kos.cover} alt={kos.name} loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform .6s cubic-bezier(.2,.7,.2,1)' }} />
        ) : (
          <Box sx={{ height: '100%', display: 'grid', placeItems: 'center', color: 'grey.500' }}><Icon sx={{ fontSize: 56 }}>apartment</Icon></Box>
        )}
        <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(15,22,41,0) 55%, rgba(15,22,41,0.55) 100%)', pointerEvents: 'none' }} />
        <Stack direction="row" spacing={0.5} sx={{ position: 'absolute', top: 10, left: 10 }}>
          <Chip size="small" label={KOS_TYPES[kos.type]} sx={glass} />
          {full && <Chip size="small" label="Penuh" sx={{ ...glass, color: 'error.main' }} />}
          {few && <Chip size="small" label={`Sisa ${kos.available_units} kamar`} sx={{ ...glass, bgcolor: 'secondary.main', color: NAVY }} />}
        </Stack>
        <FavoriteButton kos={kos} />
        <Box className="cta" sx={{ position: 'absolute', left: 12, bottom: 12, display: 'flex', alignItems: 'center', gap: 0.5, color: '#fff', fontSize: 13, fontWeight: 600, opacity: 0, transform: 'translateY(8px)', transition: 'all .3s' }}>
          Lihat detail <Icon sx={{ fontSize: 16 }}>arrow_forward</Icon>
        </Box>
      </Box>
      <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 0.25, p: 2.25, '&:last-child': { pb: 2.25 } }}>
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography sx={{ fontWeight: 700 }} noWrap>{kos.name}</Typography>
          {kos.rating ? (
            <Stack direction="row" spacing={0.25} sx={{ alignItems: 'center', flexShrink: 0 }}>
              <StarIcon sx={{ fontSize: 16, color: 'secondary.main' }} />
              <Typography variant="body2" sx={{ fontWeight: 700 }}>{kos.rating.toLocaleString('id-ID')}</Typography>
              <Typography variant="body2" color="text.secondary">({kos.review_count})</Typography>
            </Stack>
          ) : <Chip size="small" label="Baru" sx={{ height: 20, fontSize: 11, fontWeight: 700, bgcolor: 'rgba(212,162,76,0.15)', color: 'secondary.dark' }} />}
        </Stack>
        <Stack direction="row" spacing={0.25} sx={{ alignItems: 'center', color: 'text.secondary', minWidth: 0 }}>
          <Icon sx={{ fontSize: 15 }}>place</Icon>
          <Typography variant="body2" noWrap>{[kos.district, kos.city].filter(Boolean).join(', ')}</Typography>
        </Stack>
        {kos.facilities?.length > 0 && (
          <Stack direction="row" spacing={0.75} sx={{ mt: 1, alignItems: 'center', overflow: 'hidden' }}>
            {kos.facilities.slice(0, 4).map((f) => (
              <Box key={f.name} title={f.name} sx={{ width: 28, height: 28, flexShrink: 0, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: 'rgba(var(--mui-palette-primary-mainChannel) / 0.05)', color: 'text.secondary' }}>
                <Icon sx={{ fontSize: 16 }}>{f.icon || 'check'}</Icon>
              </Box>
            ))}
            {kos.facilities.length > 4 && <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>+{kos.facilities.length - 4}</Typography>}
          </Stack>
        )}
        <Box sx={{ mt: 'auto', pt: 1.5, borderTop: 1, borderColor: 'divider', marginTop: 'auto' }}>
          <Typography component="span" variant="body2" color="text.secondary">mulai </Typography>
          <Typography component="span" sx={{ fontWeight: 800, fontSize: 17, color: 'primary.main' }}>{rupiah(kos.min_price)}</Typography>
          <Typography component="span" variant="body2" color="text.secondary"> / bulan</Typography>
        </Box>
      </CardContent>
      </CardActionArea>
    </Card>
  )
}
