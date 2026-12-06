import { useState } from 'react'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material'
import { formatDateTime, post, rupiah, usePagedApi, useUrlFilters, WITHDRAWAL_STATUS } from '../../api'
import { TablePaging } from '../../components/Paging'
import { useToast } from '../../components/Toast'
import { ErrorBox, PageTitle, WithdrawalStatus } from '../../components/Common'
import { SkeletonRows } from '../../components/Skeletons'

const PAGE_SIZE = 20

export default function Withdrawals() {
  const toast = useToast()
  const [filters, setFilter] = useUrlFilters()
  // Requests waiting for a transfer are shown first; "all" lists every status.
  const status = filters.status || 'requested'
  const { items, total, page, limit, setPage, loading, error, reload } = usePagedApi('admin/withdrawals/list', { status }, PAGE_SIZE)
  const [dialog, setDialog] = useState(null)
  const [form, setForm] = useState({ transferRef: '', adminNote: '' })

  const open = (w, action) => {
    setForm({ transferRef: '', adminNote: '' })
    setDialog({ w, action })
  }

  const submit = async () => {
    try {
      await post('admin/withdrawals/process', { id: dialog.w.id, action: dialog.action, ...form })
      toast(dialog.action === 'paid' ? 'Penarikan ditandai sudah ditransfer' : 'Penarikan ditolak')
      setDialog(null)
      reload()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  return (
    <Box>
      <PageTitle title="Penarikan Saldo" subtitle="Transfer manual ke rekening pemilik, lalu tandai sebagai sudah ditransfer." />
      <TextField select label="Status" value={status} onChange={(e) => setFilter('status', e.target.value === 'requested' ? '' : e.target.value)} sx={{ maxWidth: 220, mb: 2 }}>
        <MenuItem value="all">Semua</MenuItem>
        {Object.entries(WITHDRAWAL_STATUS).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
      </TextField>
      <ErrorBox message={error} />
      {(
        <TableContainer component={Paper} variant="outlined">
          <Table size="small" sx={{ opacity: loading ? 0.6 : 1, transition: 'opacity .15s' }}>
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
              {!items && <SkeletonRows columns={7} />}
              {(items || []).map((w) => (
                <TableRow key={w.id}>
                  <TableCell>{formatDateTime(w.createdAt)}</TableCell>
                  <TableCell>{w.ownerName}<br /><small>{w.ownerEmail}</small></TableCell>
                  <TableCell align="right">{rupiah(w.amount)}</TableCell>
                  <TableCell>{w.bankName} · {w.bankAccountNo}<br /><small>a.n. {w.bankAccountName}</small></TableCell>
                  <TableCell><WithdrawalStatus status={w.status} /></TableCell>
                  <TableCell>{[w.transferRef && `Ref: ${w.transferRef}`, w.adminNote].filter(Boolean).join(' · ') || '-'}</TableCell>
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
              {items && !items.length && <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>Tidak ada data</TableCell></TableRow>}
            </TableBody>
          </Table>
          <TablePaging total={total} page={page} limit={limit} onChange={setPage} />
        </TableContainer>
      )}
      <Dialog open={!!dialog} onClose={() => setDialog(null)} fullWidth maxWidth="xs">
        <DialogTitle>{dialog?.action === 'paid' ? 'Konfirmasi Transfer' : 'Tolak Penarikan'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {dialog && <Typography variant="body2" color="text.secondary">{rupiah(dialog.w.amount)} ke {dialog.w.bankName} {dialog.w.bankAccountNo} a.n. {dialog.w.bankAccountName}</Typography>}
            {dialog?.action === 'paid' && <TextField label="No. referensi transfer" value={form.transferRef} onChange={(e) => setForm({ ...form, transferRef: e.target.value })} />}
            <TextField label={dialog?.action === 'paid' ? 'Catatan (opsional)' : 'Alasan penolakan'} multiline minRows={2} value={form.adminNote} onChange={(e) => setForm({ ...form, adminNote: e.target.value })} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog(null)}>Batal</Button>
          <Button variant="contained" color={dialog?.action === 'paid' ? 'primary' : 'error'} onClick={submit}>Simpan</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
