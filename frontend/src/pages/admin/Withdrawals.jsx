import { useState } from 'react'
import { Button, Container, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material'
import { formatDateTime, post, rupiah, useApi, WITHDRAWAL_STATUS } from '../../api'
import { useToast } from '../../components/Toast'
import { ErrorBox, PageTitle, WithdrawalStatus } from '../../components/Common'
import { SkeletonRows } from '../../components/Skeletons'

export default function Withdrawals() {
  const toast = useToast()
  const [status, setStatus] = useState('requested')
  const { data, loading, error, reload } = useApi('admin/withdrawals/list.php', { status })
  const [dialog, setDialog] = useState(null)
  const [form, setForm] = useState({ transfer_ref: '', admin_note: '' })

  const open = (w, action) => {
    setForm({ transfer_ref: '', admin_note: '' })
    setDialog({ w, action })
  }

  const submit = async () => {
    try {
      await post('admin/withdrawals/process.php', { id: dialog.w.id, action: dialog.action, ...form })
      toast(dialog.action === 'paid' ? 'Penarikan ditandai sudah ditransfer' : 'Penarikan ditolak')
      setDialog(null)
      reload()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  return (
    <Container sx={{ py: 4 }}>
      <PageTitle title="Penarikan Saldo" subtitle="Transfer manual ke rekening pemilik, lalu tandai sebagai sudah ditransfer." />
      <TextField select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ maxWidth: 220, mb: 2 }}>
        <MenuItem value="">Semua</MenuItem>
        {Object.entries(WITHDRAWAL_STATUS).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
      </TextField>
      <ErrorBox message={error} />
      {(
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Tanggal</TableCell>
                <TableCell>Pemilik</TableCell>
                <TableCell align="right">Nominal</TableCell>
                <TableCell>Rekening Tujuan</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Keterangan</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {!data && <SkeletonRows columns={7} />}
              {(data || []).map((w) => (
                <TableRow key={w.id}>
                  <TableCell>{formatDateTime(w.created_at)}</TableCell>
                  <TableCell>{w.owner_name}<br /><small>{w.owner_email}</small></TableCell>
                  <TableCell align="right">{rupiah(w.amount)}</TableCell>
                  <TableCell>{w.bank_name} · {w.bank_account_no}<br /><small>a.n. {w.bank_account_name}</small></TableCell>
                  <TableCell><WithdrawalStatus status={w.status} /></TableCell>
                  <TableCell>{[w.transfer_ref && `Ref: ${w.transfer_ref}`, w.admin_note].filter(Boolean).join(' · ') || '-'}</TableCell>
                  <TableCell align="right">
                    {w.status === 'requested' && (
                      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                        <Button size="small" color="error" onClick={() => open(w, 'rejected')}>Tolak</Button>
                        <Button size="small" variant="contained" onClick={() => open(w, 'paid')}>Sudah Ditransfer</Button>
                      </Stack>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {data && !data.length && <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>Tidak ada data</TableCell></TableRow>}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      <Dialog open={!!dialog} onClose={() => setDialog(null)} fullWidth maxWidth="xs">
        <DialogTitle>{dialog?.action === 'paid' ? 'Konfirmasi Transfer' : 'Tolak Penarikan'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {dialog && <Typography variant="body2" color="text.secondary">{rupiah(dialog.w.amount)} ke {dialog.w.bank_name} {dialog.w.bank_account_no} a.n. {dialog.w.bank_account_name}</Typography>}
            {dialog?.action === 'paid' && <TextField label="No. referensi transfer" value={form.transfer_ref} onChange={(e) => setForm({ ...form, transfer_ref: e.target.value })} />}
            <TextField label={dialog?.action === 'paid' ? 'Catatan (opsional)' : 'Alasan penolakan'} multiline minRows={2} value={form.admin_note} onChange={(e) => setForm({ ...form, admin_note: e.target.value })} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog(null)}>Batal</Button>
          <Button variant="contained" color={dialog?.action === 'paid' ? 'primary' : 'error'} onClick={submit}>Simpan</Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}
