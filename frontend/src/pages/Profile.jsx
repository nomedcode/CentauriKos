import { useState } from 'react'
import { Box, Button, Container, Paper, Stack, TextField, Typography } from '@mui/material'
import PhotoCameraOutlined from '@mui/icons-material/PhotoCameraOutlined'
import { post } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../components/Toast'
import { PageTitle, UserAvatar } from '../components/Common'

export default function Profile() {
  const { user, setUser } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '', current_password: '', new_password: '' })
  const [uploading, setUploading] = useState(false)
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

  const uploadPhoto = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    const body = new FormData()
    body.append('photo', file)
    setUploading(true)
    try {
      setUser(await post('auth/avatar.php', body))
      toast('Foto profil diperbarui')
    } catch (err) {
      toast(err.message, 'error')
    }
    setUploading(false)
  }

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <PageTitle title="Profil" subtitle={user.email} />
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack direction="row" spacing={2.5} sx={{ alignItems: 'center', mb: 3 }}>
          <UserAvatar name={user.name} src={user.avatar} size={80} />
          <Box>
            <Typography sx={{ fontWeight: 600, mb: 1 }}>Foto profil</Typography>
            <Button component="label" variant="outlined" size="small" startIcon={<PhotoCameraOutlined />} disabled={uploading}>
              {uploading ? 'Mengunggah...' : user.avatar ? 'Ganti foto' : 'Unggah foto'}
              <input hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPhoto} />
            </Button>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>JPG, PNG, atau WEBP. Maksimal 5MB.</Typography>
          </Box>
        </Stack>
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
