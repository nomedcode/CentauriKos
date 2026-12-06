import { Link as RouterLink } from 'react-router-dom'
import { Box, Button, Chip, Link, TableCell, TableRow } from '@mui/material'
import { formatDate, KOS_TYPES, post, usePagedApi, useUrlFilters } from '../../api'
import { TablePaging } from '../../components/Paging'
import { DataTable, EmptyRow, TableFilters, useTableSort } from '../../components/DataTable'
import { useToast } from '../../components/Toast'
import { ErrorBox, PageTitle } from '../../components/Common'
import { SkeletonRows } from '../../components/Skeletons'

const STATUS = { active: ['Aktif', 'success'], inactive: ['Nonaktif', 'default'], suspended: ['Ditangguhkan', 'error'] }

const PAGE_SIZE = 20

const FILTERS = [
  { key: 'name', label: 'Nama' },
  { key: 'city', label: 'Kota' },
  { key: 'owner', label: 'Pemilik' },
  { key: 'type', label: 'Tipe', options: [['', 'Semua'], ...Object.entries(KOS_TYPES)] },
  { key: 'status', label: 'Status', options: [['', 'Semua'], ...Object.entries(STATUS).map(([value, [label]]) => [value, label])] },
]

const COLUMNS = [
  { key: 'name', label: 'Nama' },
  { key: 'type', label: 'Tipe' },
  { key: 'city', label: 'Kota' },
  { key: 'owner', label: 'Pemilik' },
  { key: 'paidBookings', label: 'Booking lunas', align: 'right' },
  { key: 'createdAt', label: 'Dibuat' },
  { key: 'status', label: 'Status' },
  { label: '' },
]

export default function KosAdmin() {
  const toast = useToast()
  const [filters, setFilter] = useUrlFilters()
  const sorting = useTableSort(filters, setFilter, 'createdAt')
  const { items, total, page, limit, setPage, loading, error, reload } = usePagedApi('admin/properties/list', filters, PAGE_SIZE)

  const setStatus = async (k, status) => {
    try {
      await post('admin/properties/status', { id: k.id, status })
      toast(status === 'suspended' ? 'Kos ditangguhkan' : 'Kos diaktifkan')
      reload()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  return (
    <Box>
      <PageTitle title="Kos" />
      <TableFilters fields={FILTERS} values={filters} onChange={setFilter} />
      <ErrorBox message={error} />
      <DataTable columns={COLUMNS} {...sorting} dimmed={loading && !!items} footer={<TablePaging total={total} page={page} limit={limit} onChange={setPage} />}>
        {!items && <SkeletonRows columns={COLUMNS.length} />}
        {items?.map((k) => (
          <TableRow key={k.id} hover>
            <TableCell><Link component={RouterLink} to={`/properties/${k.id}`}>{k.name}</Link></TableCell>
            <TableCell>{KOS_TYPES[k.type]}</TableCell>
            <TableCell>{k.city}</TableCell>
            <TableCell>{k.ownerName}<br /><small>{k.ownerEmail}</small></TableCell>
            <TableCell align="right">{k.paidBookings}</TableCell>
            <TableCell>{formatDate(k.createdAt)}</TableCell>
            <TableCell><Chip size="small" variant="outlined" label={STATUS[k.status][0]} color={STATUS[k.status][1]} /></TableCell>
            <TableCell align="right">
              {k.status === 'suspended'
                ? <Button size="small" onClick={() => setStatus(k, 'active')}>Aktifkan</Button>
                : <Button size="small" color="error" onClick={() => setStatus(k, 'suspended')}>Tangguhkan</Button>}
            </TableCell>
          </TableRow>
        ))}
        {items && !items.length && <EmptyRow columns={COLUMNS.length} text="Tidak ada kos" />}
      </DataTable>
    </Box>
  )
}
