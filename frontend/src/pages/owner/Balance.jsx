import { useState } from 'react'
import { Box, Button, Container, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material'
import { formatDateTime, post, rupiah, useApi } from '../../api'
import { useAuth } from '../../auth'
import { useToast } from '../../components/Toast'
import { ErrorBox, gridCols, PageTitle, StatCard, WithdrawalStatus } from '../../components/Common'
import { Block, SkeletonRows, StatGridSkeleton, Text } from '../../components/Skeletons'

export default function Balance() {
  const { user, setUser } = useAuth()
  const toast = useToast()
  const { data, loading, error, reload } = useApi('owner/withdrawals/list.php')
  const [bank, setBank] = useState({ bank_name: user.bank_name || '', bank_account_no: user.bank_account_no || '', bank_account_name: user.bank_account_name || '' })
  const [amount, setAmount] = useState('')

  const saveBank = async (e) => {
    e.preventDefault()
    try {
      setUser(await post('owner/bank.php', bank))
      toast('Rekening disimpan')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const withdraw = async (e) => {
    e.preventDefault()
    try {
      await post('owner/withdrawals/request.php', { amount })
      toast('Permintaan penarikan dikirim')
      setAmount('')
      reload()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
    <Container sx={{ py: 4 }}>
      <PageTitle title="Saldo & Penarikan" subtitle="Pembayaran penyewa masuk ke saldo Anda dan dapat ditarik ke rekening bank." />
      <ErrorBox message={error} />
      {loading && !data && (
        <Stack spacing={3}>
          <StatGridSkeleton count={4} cols={[1, 2, 4]} />
          <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
            {[3, 1].map((fields, i) => (
              <Paper key={i} variant="outlined" sx={{ p: 3 }}>
                <Stack spacing={2}>
                  <Text variant="h6" width={140} />
                  {Array.from({ length: fields }, (_, f) => <Block key={f} height={40} />)}
                  {i === 1 && <><Text variant="body2" width="90%" /><Text variant="body2" width="60%" /></>}
                  <Block width={150} height={36} />
                </Stack>
              </Paper>
            ))}
          </Box>
          <TableContainer component={Paper} variant="outlined"><Table size="small"><TableBody><SkeletonRows columns={5} rows={3} /></TableBody></Table></TableContainer>
        </Stack>
      )}
      {data && (
        <Stack spacing={3}>
          <Box sx={gridCols(1, 2, 4)}>
            <StatCard icon="account_balance_wallet" label="Saldo tersedia" value={rupiah(data.balance.balance)} />
            <StatCard icon="payments" label="Total pendapatan" value={rupiah(data.balance.earned)} />
            <StatCard icon="hourglass_top" label="Sedang diproses" value={rupiah(data.balance.pending_withdrawal)} />
            <StatCard icon="check_circle" label="Sudah ditarik" value={rupiah(data.balance.withdrawn)} />
          </Box>
          <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Stack component="form" spacing={2} onSubmit={saveBank}>
                <Typography variant="h6">Rekening Bank</Typography>
                <TextField label="Nama bank" required value={bank.bank_name} onChange={(e) => setBank({ ...bank, bank_name: e.target.value })} />
                <TextField label="No. rekening" required value={bank.bank_account_no} onChange={(e) => setBank({ ...bank, bank_account_no: e.target.value })} />
                <TextField label="Nama pemilik rekening" required value={bank.bank_account_name} onChange={(e) => setBank({ ...bank, bank_account_name: e.target.value })} />
                <Button type="submit" variant="outlined" sx={{ alignSelf: 'flex-start' }}>Simpan Rekening</Button>
              </Stack>
            </Paper>
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Stack component="form" spacing={2} onSubmit={withdraw}>
                <Typography variant="h6">Tarik Saldo</Typography>
                <TextField label="Nominal" type="number" required value={amount} onChange={(e) => setAmount(e.target.value)} helperText={`Minimal ${rupiah(data.min_withdrawal)}`} />
                <Typography variant="body2" color="text.secondary">Dana akan ditransfer admin ke rekening yang tersimpan, biasanya dalam 1–2 hari kerja.</Typography>
                <Button type="submit" variant="contained" sx={{ alignSelf: 'flex-start' }} disabled={!user.bank_account_no}>Ajukan Penarikan</Button>
              </Stack>
            </Paper>
          </Box>
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Tanggal</TableCell>
                  <TableCell align="right">Nominal</TableCell>
                  <TableCell>Rekening</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Keterangan</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.items.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell>{formatDateTime(w.created_at)}</TableCell>
                    <TableCell align="right">{rupiah(w.amount)}</TableCell>
                    <TableCell>{w.bank_name} {w.bank_account_no}</TableCell>
                    <TableCell><WithdrawalStatus status={w.status} /></TableCell>
                    <TableCell>{[w.transfer_ref && `Ref: ${w.transfer_ref}`, w.admin_note].filter(Boolean).join(' · ') || '-'}</TableCell>
                  </TableRow>
                ))}
                {!data.items.length && <TableRow><TableCell colSpan={5} align="center" sx={{ color: 'text.secondary', py: 4 }}>Belum ada penarikan</TableCell></TableRow>}
              </TableBody>
            </Table>
          </TableContainer>
        </Stack>
      )}
    </Container>
  )
}
