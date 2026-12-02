import { useState } from 'react'
import { Button, Container, Paper, Stack, TextField, Typography } from '@mui/material'
import { post } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../components/Toast'
import { PageTitle } from '../components/Common'

export default function Profile() {
  const { user, setUser } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '', current_password: '', new_password: '' })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    try {
      setUser(await post('auth/profile.php', form))
      setForm({ ...form, current_password: '', new_password: '' })
      toast('Profil disimpan')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <PageTitle title="Profil" subtitle={user.email} />
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack component="form" spacing={2} onSubmit={submit}>
          <TextField label="Nama" required value={form.name} onChange={set('name')} />
          <TextField label="No. HP" required value={form.phone} onChange={set('phone')} />
          <Typography variant="subtitle2" sx={{ pt: 1 }}>Ganti kata sandi (opsional)</Typography>
          <TextField label="Kata sandi saat ini" type="password" value={form.current_password} onChange={set('current_password')} />
          <TextField label="Kata sandi baru" type="password" value={form.new_password} onChange={set('new_password')} />
          <Button type="submit" variant="contained" sx={{ alignSelf: 'flex-start' }}>Simpan</Button>
        </Stack>
      </Paper>
    </Container>
  )
}
