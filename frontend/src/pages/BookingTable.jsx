import { useNavigate } from 'react-router-dom'
import { Box, TableCell, TableRow } from '@mui/material'
import { BOOKING_STATUS, formatDate, formatDateTime, rupiah, usePagedApi, useUrlFilters } from '../api'
import { TablePaging } from '../components/Paging'
import { DataTable, EmptyRow, TableFilters, useTableSort } from '../components/DataTable'
import { BookingStatus, ErrorBox, PageTitle } from '../components/Common'
import { SkeletonRows } from '../components/Skeletons'

const PAGE_SIZE = 20
const FILTERS = [
  { key: 'code', label: 'Kode' },
  { key: 'kos', label: 'Kos' },
  { key: 'room', label: 'Tipe Kamar' },
  { key: 'seeker', label: 'Penyewa' },
  { key: 'status', label: 'Status', options: [['', 'Semua'], ...Object.entries(BOOKING_STATUS).map(([value, s]) => [value, s.label])] },
]

export default function BookingTable({ title, admin }) {
  const navigate = useNavigate()
  const [filters, setFilter] = useUrlFilters()
  const sorting = useTableSort(filters, setFilter, 'createdAt')
  const { items, total, page, limit, setPage, loading, error } = usePagedApi('bookings/list', filters, PAGE_SIZE)

  const columns = [
    { key: 'code', label: 'Kode' },
    { key: 'kos', label: 'Kos' },
    { key: 'room', label: 'Tipe Kamar' },
    { key: 'seeker', label: 'Penyewa' },
    { key: 'startDate', label: 'Mulai' },
    { key: 'months', label: 'Durasi', align: 'right' },
    admin ? { key: 'total', label: 'Total', align: 'right' } : { key: 'subtotal', label: 'Pendapatan', align: 'right' },
    ...(admin ? [{ key: 'platformFee', label: 'Fee', align: 'right' }] : []),
    { key: 'status', label: 'Status' },
    { key: 'createdAt', label: 'Diajukan' },
  ]

  return (
    <Box>
      <PageTitle title={title} />
      <TableFilters fields={FILTERS} values={filters} onChange={setFilter} />
      <ErrorBox message={error} />
      <DataTable columns={columns} {...sorting} dimmed={loading && !!items} footer={<TablePaging total={total} page={page} limit={limit} onChange={setPage} />}>
        {!items && <SkeletonRows columns={columns.length} />}
        {items?.map((b) => (
          <TableRow key={b.id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/console/bookings/${b.id}`)}>
            <TableCell>{b.code}</TableCell>
            <TableCell>{b.kosName}</TableCell>
            <TableCell>{b.roomName}</TableCell>
            <TableCell>{b.seekerName}</TableCell>
            <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(b.startDate)}</TableCell>
            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{b.months} bulan</TableCell>
            <TableCell align="right">{rupiah(admin ? b.total : b.subtotal)}</TableCell>
            {admin && <TableCell align="right">{rupiah(b.platformFee)}</TableCell>}
            <TableCell><BookingStatus status={b.status} filled /></TableCell>
            <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(b.createdAt)}</TableCell>
          </TableRow>
        ))}
        {items && !items.length && <EmptyRow columns={columns.length} text="Belum ada booking" />}
      </DataTable>
    </Box>
  )
}
