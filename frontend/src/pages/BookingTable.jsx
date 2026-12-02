import { useNavigate, useSearchParams } from 'react-router-dom'
import { Container, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField } from '@mui/material'
import { BOOKING_STATUS, formatDate, formatDateTime, rupiah, useApi } from '../api'
import { BookingStatus, Empty, ErrorBox, PageTitle } from '../components/Common'
import { SkeletonRows } from '../components/Skeletons'

export default function BookingTable({ title, admin }) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const filters = Object.fromEntries(params)
  const { data, loading, error } = useApi('bookings/list.php', filters)
  const set = (k, v) => setParams(Object.fromEntries(Object.entries({ ...filters, [k]: v }).filter(([, x]) => x)))

  return (
    <Container sx={{ py: 4 }}>
      <PageTitle title={title} />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
        <TextField label="Cari kode, kos, atau penyewa" defaultValue={filters.q || ''} onKeyDown={(e) => e.key === 'Enter' && set('q', e.target.value)} sx={{ maxWidth: { sm: 320 } }} />
        <TextField select label="Status" value={filters.status || ''} onChange={(e) => set('status', e.target.value)} sx={{ maxWidth: { sm: 240 } }}>
          <MenuItem value="">Semua status</MenuItem>
          {Object.entries(BOOKING_STATUS).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
        </TextField>
      </Stack>
      <ErrorBox message={error} />
      {loading || data?.length ? (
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
              {loading ? <SkeletonRows columns={admin ? 8 : 7} /> : data.map((b) => (
                <TableRow key={b.id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/bookings/${b.id}`)}>
                  <TableCell>{b.code}</TableCell>
                  <TableCell>{b.kos_name}<br /><small>{b.room_name}</small></TableCell>
                  <TableCell>{b.seeker_name}</TableCell>
                  <TableCell>{formatDate(b.start_date)}<br /><small>{b.months} bulan</small></TableCell>
                  <TableCell align="right">{rupiah(admin ? b.total : b.subtotal)}</TableCell>
                  {admin && <TableCell align="right">{rupiah(b.platform_fee)}</TableCell>}
                  <TableCell><BookingStatus status={b.status} /></TableCell>
                  <TableCell>{formatDateTime(b.created_at)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : <Empty icon="event_note" text="Belum ada booking" />}
    </Container>
  )
}
