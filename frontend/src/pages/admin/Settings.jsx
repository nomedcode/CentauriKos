import { useEffect, useState } from 'react'
import { Button, Container, InputAdornment, Paper, Stack, TextField } from '@mui/material'
import { post, useApi } from '../../api'
import { useToast } from '../../components/Toast'
import { Loading, PageTitle } from '../../components/Common'

export default function Settings() {
  const toast = useToast()
  const { data } = useApi('config.php')
  const [form, setForm] = useState(null)
  useEffect(() => { if (data) setForm(data) }, [data])
  if (!form) return <Loading />
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    try {
      await post('admin/settings/save.php', form)
      toast('Pengaturan disimpan')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <PageTitle title="Pengaturan" />
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack component="form" spacing={2.5} onSubmit={save}>
          <TextField label="Platform fee" type="number" value={form.platform_fee_percent} onChange={set('platform_fee_percent')} helperText="Persentase dari biaya sewa, dibayar oleh pencari kos" slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> }, htmlInput: { step: '0.1', min: 0, max: 50 } }} />
          <TextField label="Batas waktu pembayaran" type="number" value={form.payment_window_hours} onChange={set('payment_window_hours')} helperText="Setelah pemilik menyetujui pengajuan" slotProps={{ input: { endAdornment: <InputAdornment position="end">jam</InputAdornment> } }} />
          <TextField label="Minimal penarikan" type="number" value={form.min_withdrawal} onChange={set('min_withdrawal')} slotProps={{ input: { startAdornment: <InputAdornment position="start">Rp</InputAdornment> } }} />
          <Button type="submit" variant="contained" sx={{ alignSelf: 'flex-start' }}>Simpan</Button>
        </Stack>
      </Paper>
    </Container>
  )
}
