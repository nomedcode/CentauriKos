import { useState } from 'react'
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Button, Container, Link, Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import PersonSearchIcon from '@mui/icons-material/PersonSearch'
import HomeWorkIcon from '@mui/icons-material/HomeWork'
import { homeFor, useAuth } from '../auth'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [form, setForm] = useState({ role: params.get('role') === 'owner' ? 'owner' : 'seeker', name: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const user = await register(form)
      navigate(homeFor(user), { replace: true })
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  return (
    <Container maxWidth="xs" sx={{ py: 6 }}>
      <Paper variant="outlined" sx={{ p: 4 }}>
        <Typography variant="h5" sx={{ mb: 3 }}>Buat Akun</Typography>
        <Stack component="form" spacing={2} onSubmit={submit}>
          {error && <Alert severity="error">{error}</Alert>}
          <ToggleButtonGroup exclusive fullWidth value={form.role} onChange={(_, v) => v && setForm({ ...form, role: v })}>
            <ToggleButton value="seeker" sx={{ gap: 1, textTransform: 'none' }}><PersonSearchIcon fontSize="small" /> Pencari Kos</ToggleButton>
            <ToggleButton value="owner" sx={{ gap: 1, textTransform: 'none' }}><HomeWorkIcon fontSize="small" /> Pemilik Kos</ToggleButton>
          </ToggleButtonGroup>
          <TextField label="Nama lengkap" required value={form.name} onChange={set('name')} />
          <TextField label="Email" type="email" required value={form.email} onChange={set('email')} />
          <TextField label="No. HP / WhatsApp" required value={form.phone} onChange={set('phone')} />
          <TextField label="Kata sandi" type="password" required helperText="Minimal 8 karakter" value={form.password} onChange={set('password')} />
          <Typography variant="caption" color="text.secondary">Dengan mendaftar, kamu menyetujui <Link component={RouterLink} to="/terms">Syarat & Ketentuan</Link> dan <Link component={RouterLink} to="/privacy">Kebijakan Privasi</Link>.</Typography>
          <Button type="submit" variant="contained" size="large" disabled={loading}>Daftar</Button>
          <Typography variant="body2" sx={{ textAlign: 'center' }}>Sudah punya akun? <Link component={RouterLink} to="/login">Masuk</Link></Typography>
        </Stack>
      </Paper>
    </Container>
  )
}
