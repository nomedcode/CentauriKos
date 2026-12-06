import { useNavigate } from 'react-router-dom'
import { Box, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField } from '@mui/material'
import { BOOKING_STATUS, formatDate, formatDateTime, rupiah, usePagedApi, useUrlFilters } from '../api'
import { TablePaging } from '../components/Paging'
import { BookingStatus, Empty, ErrorBox, PageTitle } from '../components/Common'
import { SkeletonRows } from '../components/Skeletons'

const PAGE_SIZE = 20

export default function BookingTable({ title, admin }) {
  const navigate = useNavigate()
  const [filters, set] = useUrlFilters()
  const { items, total, page, limit, setPage, loading, error } = usePagedApi('bookings/list', filters, PAGE_SIZE)

  return (
    <Box>
      <PageTitle title={title} />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
        <TextField label="Cari kode, kos, atau penyewa" defaultValue={filters.q || ''} onKeyDown={(e) => e.key === 'Enter' && set('q', e.target.value)} sx={{ maxWidth: { sm: 320 } }} />
        <TextField select label="Status" value={filters.status || ''} onChange={(e) => set('status', e.target.value)} sx={{ maxWidth: { sm: 240 } }}>
          <MenuItem value="">Semua status</MenuItem>
          {Object.entries(BOOKING_STATUS).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
        </TextField>
      </Stack>
      <ErrorBox message={error} />
      {loading || items?.length ? (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Kode</TableCell>
                <TableCell>Kos / Kamar</TableCell>
                <TableCell>Penyewa</TableCell>
                <TableCell>Periode</TableCell>
                <TableCell align="right">{admin ? 'Total' : 'Pendapatan'}</TableCell>
                {admin && <TableCell align="right">Fee</TableCell>}
                <TableCell>Status</TableCell>
                <TableCell>Diajukan</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? <SkeletonRows columns={admin ? 8 : 7} /> : items.map((b) => (
                <TableRow key={b.id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/console/bookings/${b.id}`)}>
                  <TableCell>{b.code}</TableCell>
                  <TableCell>{b.kosName}<br /><small>{b.roomName}</small></TableCell>
                  <TableCell>{b.seekerName}</TableCell>
                  <TableCell>{formatDate(b.startDate)}<br /><small>{b.months} bulan</small></TableCell>
                  <TableCell align="right">{rupiah(admin ? b.total : b.subtotal)}</TableCell>
                  {admin && <TableCell align="right">{rupiah(b.platformFee)}</TableCell>}
                  <TableCell><BookingStatus status={b.status} /></TableCell>
                  <TableCell>{formatDateTime(b.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePaging total={total} page={page} limit={limit} onChange={setPage} />
        </TableContainer>
      ) : <Empty icon="event_note" text="Belum ada booking" />}
    </Box>
  )
}
