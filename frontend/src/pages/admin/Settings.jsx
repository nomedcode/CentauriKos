import { useEffect, useState } from 'react'
import { Box, Button, Container, InputAdornment, Paper, Stack, TextField } from '@mui/material'
import { post, useApi } from '../../api'
import { useToast } from '../../components/Toast'
import { PageTitle } from '../../components/Common'
import { Block, Text } from '../../components/Skeletons'

export default function Settings() {
  const toast = useToast()
  const { data } = useApi('config')
  const [form, setForm] = useState(null)
  useEffect(() => { if (data) setForm(data) }, [data])
  if (!form) {
    return (
      <Container maxWidth="sm" sx={{ py: 4 }}>
        <PageTitle title="Pengaturan" />
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={2.5}>
            {[0, 1, 2].map((i) => <Box key={i}><Block height={40} /><Text variant="caption" width="60%" sx={{ mt: 0.5, mx: 1.75 }} /></Box>)}
            <Block width={90} height={36} />
          </Stack>
        </Paper>
      </Container>
    )
  }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    try {
      await post('admin/settings/save', {
        platformFeePercent: Number(form.platformFeePercent),
        paymentWindowHours: Number(form.paymentWindowHours),
        minWithdrawal: Number(form.minWithdrawal),
      })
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
          <TextField label="Platform fee" type="number" value={form.platformFeePercent} onChange={set('platformFeePercent')} helperText="Persentase dari biaya sewa, dibayar oleh pencari kos" slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> }, htmlInput: { step: '0.1', min: 0, max: 50 } }} />
          <TextField label="Batas waktu pembayaran" type="number" value={form.paymentWindowHours} onChange={set('paymentWindowHours')} helperText="Setelah pemilik menyetujui pengajuan" slotProps={{ input: { endAdornment: <InputAdornment position="end">jam</InputAdornment> } }} />
          <TextField label="Minimal penarikan" type="number" value={form.minWithdrawal} onChange={set('minWithdrawal')} slotProps={{ input: { startAdornment: <InputAdornment position="start">Rp</InputAdornment> } }} />
          <Button type="submit" variant="contained" sx={{ alignSelf: 'flex-start' }}>Simpan</Button>
        </Stack>
      </Paper>
    </Container>
  )
}
