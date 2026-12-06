import { useState } from 'react'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TableCell, TableRow, TextField, Typography } from '@mui/material'
import { formatDateTime, post, rupiah, usePagedApi, useUrlFilters, WITHDRAWAL_STATUS } from '../../api'
import { TablePaging } from '../../components/Paging'
import { DataTable, EmptyRow, TableFilters, useTableSort } from '../../components/DataTable'
import { useToast } from '../../components/Toast'
import { ErrorBox, PageTitle, WithdrawalStatus } from '../../components/Common'
import { SkeletonRows } from '../../components/Skeletons'

const PAGE_SIZE = 20

// Requests waiting for a transfer are shown by default; "all" lists every status.
const FILTERS = [
  { key: 'owner', label: 'Pemilik' },
  { key: 'bank', label: 'Rekening' },
  { key: 'status', label: 'Status', options: [...Object.entries(WITHDRAWAL_STATUS).map(([value, s]) => [value, s.label]), ['all', 'Semua']] },
]

const COLUMNS = [
  { key: 'createdAt', label: 'Tanggal' },
  { key: 'owner', label: 'Pemilik' },
  { key: 'amount', label: 'Nominal', align: 'right' },
  { key: 'bank', label: 'Rekening Tujuan' },
  { key: 'status', label: 'Status' },
  { key: 'note', label: 'Keterangan' },
  { label: '' },
]

export default function Withdrawals() {
  const toast = useToast()
  const [filters, setFilter] = useUrlFilters()
  // Requests waiting for a transfer are shown first; "all" lists every status.
  const status = filters.status || 'requested'
  const sorting = useTableSort(filters, setFilter, 'createdAt')
  const { items, total, page, limit, setPage, loading, error, reload } = usePagedApi('admin/withdrawals/list', { ...filters, status }, PAGE_SIZE)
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
      <TableFilters fields={FILTERS} values={{ ...filters, status }} onChange={(key, value) => setFilter(key, key === 'status' && value === 'requested' ? '' : value)} />
      <ErrorBox message={error} />
      <DataTable columns={COLUMNS} {...sorting} dimmed={loading && !!items} footer={<TablePaging total={total} page={page} limit={limit} onChange={setPage} />}>
        {!items && <SkeletonRows columns={COLUMNS.length} />}
        {items?.map((w) => (
          <TableRow key={w.id} hover>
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
        {items && !items.length && <EmptyRow columns={COLUMNS.length} text="Tidak ada data" />}
      </DataTable>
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
