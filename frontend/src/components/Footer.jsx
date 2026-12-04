import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Box, CircularProgress, Container, IconButton, InputBase, Stack, Typography } from '@mui/material'
import { NAVY } from '../theme'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import { post } from '../api'
import { useToast } from './Toast'
import { CONTACT } from '../pages/Legal'
import Logo from './Logo'
import Constellation from './Constellation'

// Only the links people actually look for in a footer; browsing links live in the navbar.
const LINKS = [
  ['/search', 'Cari kos'],
  ['/register?role=owner', 'Daftarkan kos'],
  ['/terms', 'Syarat & Ketentuan'],
  ['/privacy', 'Kebijakan Privasi'],
  [`mailto:${CONTACT}`, 'Hubungi kami'],
]

const MUTED = 'rgba(255, 255, 255, 0.6)'

function Subscribe() {
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await post('newsletter/subscribe.php', { email })
      setEmail('')
      toast('Terima kasih! Kabar kos terbaru akan kami kirim ke emailmu.')
    } catch (err) {
      toast(err.message, 'error')
    }
    setLoading(false)
  }

  return (
    <Box sx={{ width: '100%', maxWidth: 400 }}>
      <Typography sx={{ fontWeight: 600, fontSize: 14, mb: 1.25, color: 'rgba(255,255,255,0.85)' }}>Dapatkan info kos terbaru</Typography>
      <Box component="form" onSubmit={submit} sx={{
        display: 'flex', alignItems: 'center', p: 0.5, pl: 2, borderRadius: 999,
        bgcolor: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.16)', transition: 'all .2s',
        '&:focus-within': { bgcolor: 'rgba(255,255,255,0.12)', borderColor: 'rgba(212,162,76,0.6)' },
      }}>
        <InputBase type="email" required placeholder="Email kamu" value={email} onChange={(e) => setEmail(e.target.value)}
          sx={{ flex: 1, color: '#fff', fontSize: 14, '& input::placeholder': { color: MUTED, opacity: 1 } }} />
        <IconButton type="submit" disabled={loading} aria-label="Berlangganan" size="small" sx={{
          width: 36, height: 36, bgcolor: 'secondary.main', color: NAVY, transition: 'transform .2s',
          '&:hover': { bgcolor: 'secondary.main', transform: 'translateX(2px)' }, '&.Mui-disabled': { bgcolor: 'secondary.main' },
        }}>
          {loading ? <CircularProgress size={16} sx={{ color: NAVY }} /> : <ArrowForwardIcon fontSize="small" />}
        </IconButton>
      </Box>
    </Box>
  )
}

function FooterLink({ to, children }) {
  const props = to.startsWith('mailto:') ? { component: 'a', href: to } : { component: RouterLink, to }
  return <Typography {...props} sx={{ color: MUTED, textDecoration: 'none', fontSize: 14, fontWeight: 500, transition: 'color .2s', '&:hover': { color: '#fff' } }}>{children}</Typography>
}

export default function Footer() {
  return (
    <Box component="footer" sx={{ bgcolor: 'night.main', color: '#fff', borderTop: '1px solid rgba(255,255,255,0.06)', position: 'relative', overflow: 'hidden' }}>
      <Box sx={{ position: 'absolute', right: -30, top: -40, width: 340, pointerEvents: 'none', display: { xs: 'none', md: 'block' } }}>
        <Constellation labels={false} opacity={0.18} spin={false} />
      </Box>
      <Container maxWidth="xl" sx={{ position: 'relative', pt: { xs: 5, md: 6 }, pb: 3 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { md: 'flex-end' }, gap: 4 }}>
          <Box sx={{ maxWidth: 380 }}>
            <Logo size={28} sx={{ mb: 1.5 }} />
            <Typography sx={{ color: MUTED, fontSize: 14, lineHeight: 1.6 }}>Cari dan sewa kos dengan foto asli, harga transparan, dan pembayaran aman.</Typography>
          </Box>
          <Subscribe />
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ mt: { xs: 4, md: 5 }, pt: 2.5, borderTop: '1px solid rgba(255,255,255,0.1)', justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 2 }}>
          <Stack direction="row" sx={{ flexWrap: 'wrap', columnGap: 3, rowGap: 1 }}>
            {LINKS.map(([to, label]) => <FooterLink key={to} to={to}>{label}</FooterLink>)}
          </Stack>
          <Typography sx={{ color: 'rgba(255,255,255,0.45)', fontSize: 13, flexShrink: 0 }}>© {new Date().getFullYear()} Centauri Kos</Typography>
        </Stack>
      </Container>
    </Box>
  )
}
