import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Box, Container, IconButton, InputBase, Stack, Typography } from '@mui/material'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import { post, useApi } from '../api'
import { useToast } from './Toast'
import { CONTACT } from '../pages/Legal'

const COLUMNS = [
  ['Cari Kos', [['/search', 'Semua kos'], ['/search?type=putra', 'Kos putra'], ['/search?type=putri', 'Kos putri'], ['/search?type=campur', 'Kos campur'], ['/search?available=1', 'Masih ada kamar']]],
  ['Pencari Kos', [['/register', 'Buat akun'], ['/favorites', 'Favorit'], ['/bookings', 'Booking saya']]],
  ['Pemilik Kos', [['/register?role=owner', 'Daftarkan kos'], ['/console/owner', 'Dashboard'], ['/console/owner/balance', 'Saldo & penarikan']]],
  ['Legal', [['/terms', 'Syarat & Ketentuan'], ['/privacy', 'Kebijakan Privasi'], [`mailto:${CONTACT}`, 'Hubungi kami']]],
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
      await post('newsletter/subscribe', { email })
      setEmail('')
      toast('Terima kasih! Kabar kos terbaru akan kami kirim ke emailmu.')
    } catch (err) {
      toast(err.message, 'error')
    }
    setLoading(false)
  }

  return (
    <Box sx={{ maxWidth: 420 }}>
      <Typography sx={{ fontWeight: 700, fontSize: 20, mb: 2 }}>Dapatkan kabar kos terbaru.</Typography>
      <Box component="form" onSubmit={submit} sx={{ display: 'flex', alignItems: 'center', borderBottom: 1, borderColor: 'rgba(255, 255, 255, 0.3)', '&:focus-within': { borderColor: '#fff' } }}>
        <InputBase type="email" required placeholder="Masukkan emailmu" value={email} onChange={(e) => setEmail(e.target.value)} sx={{ flex: 1, color: '#fff', fontSize: 17, py: 1, '& input::placeholder': { color: MUTED, opacity: 1 } }} />
        <IconButton type="submit" disabled={loading} aria-label="Berlangganan" sx={{ color: '#fff' }}><ArrowForwardIcon /></IconButton>
      </Box>
    </Box>
  )
}

function FooterLink({ to, children }) {
  const props = to.startsWith('mailto:') ? { component: 'a', href: to } : { component: RouterLink, to }
  return <Typography {...props} sx={{ color: MUTED, textDecoration: 'none', fontWeight: 500, '&:hover': { color: '#fff' } }}>{children}</Typography>
}

export default function Footer() {
  const { data: cities } = useApi('properties/cities', { limit: 8 })
  const columns = [COLUMNS[0], ['Kota', (cities || []).map((c) => [`/search?city=${encodeURIComponent(c.city)}`, c.city])], ...COLUMNS.slice(1)]
  return (
    <Box component="footer" sx={{ bgcolor: '#111', color: '#fff' }}>
      <Container maxWidth="xl" sx={{ py: { xs: 6, md: 10 }, display: 'grid', gap: 6, gridTemplateColumns: { xs: '1fr', lg: '1fr 1.7fr' } }}>
        <Box>
          <Typography sx={{ fontWeight: 800, fontSize: 17, letterSpacing: '0.08em', mb: 4 }}>CENTAURI KOS</Typography>
          <Subscribe />
          <Typography variant="body2" sx={{ color: MUTED, mt: 5 }}>© {new Date().getFullYear()} Centauri Kos. Hak cipta dilindungi.</Typography>
        </Box>
        <Box sx={{ display: 'grid', columnGap: 3, rowGap: 5, gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', md: 'repeat(5, 1fr)' } }}>
          {columns.map(([title, links]) => (
            <Box key={title}>
              <Typography sx={{ fontWeight: 700, fontSize: 17, mb: 2.5 }}>{title}</Typography>
              <Stack spacing={1.75}>
                {links.map(([to, label]) => <FooterLink key={to} to={to}>{label}</FooterLink>)}
              </Stack>
            </Box>
          ))}
        </Box>
      </Container>
    </Box>
  )
}
