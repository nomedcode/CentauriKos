import { Box, Button, Chip, Stack, TableCell, TableRow } from '@mui/material'
import { formatDate, post, usePagedApi, useUrlFilters } from '../../api'
import { TablePaging } from '../../components/Paging'
import { DataTable, EmptyRow, TableFilters, useTableSort } from '../../components/DataTable'
import { useToast } from '../../components/Toast'
import { ErrorBox, PageTitle, UserAvatar } from '../../components/Common'
import { SkeletonRows } from '../../components/Skeletons'

const ROLES = { seeker: 'Pencari', owner: 'Pemilik', admin: 'Admin' }

const PAGE_SIZE = 20

const FILTERS = [
  { key: 'name', label: 'Nama' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'No. HP' },
  { key: 'role', label: 'Peran', options: [['', 'Semua'], ...Object.entries(ROLES)] },
  { key: 'isActive', label: 'Status', options: [['', 'Semua'], ['1', 'Aktif'], ['0', 'Nonaktif']] },
]

const COLUMNS = [
  { key: 'name', label: 'Nama' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'No. HP' },
  { key: 'role', label: 'Peran' },
  { key: 'createdAt', label: 'Bergabung' },
  { key: 'isActive', label: 'Status' },
  { label: '' },
]

export default function Users() {
  const toast = useToast()
  const [filters, setFilter] = useUrlFilters()
  const sorting = useTableSort(filters, setFilter, 'createdAt')
  const { items, total, page, limit, setPage, loading, error, reload } = usePagedApi('admin/users/list', filters, PAGE_SIZE)

  const toggle = async (u) => {
    try {
      await post('admin/users/toggle', { id: u.id })
      toast(u.isActive ? 'Akun dinonaktifkan' : 'Akun diaktifkan')
      reload()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  return (
    <Box>
      <PageTitle title="Pengguna" />
      <TableFilters fields={FILTERS} values={filters} onChange={setFilter} />
      <ErrorBox message={error} />
      <DataTable columns={COLUMNS} {...sorting} dimmed={loading && !!items} footer={<TablePaging total={total} page={page} limit={limit} onChange={setPage} />}>
        {!items && <SkeletonRows columns={COLUMNS.length} />}
        {items?.map((u) => (
          <TableRow key={u.id} hover>
            <TableCell><Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}><UserAvatar name={u.name} src={u.avatar} size={24} /><span>{u.name}</span></Stack></TableCell>
            <TableCell>{u.email}</TableCell>
            <TableCell>{u.phone}</TableCell>
            <TableCell>{ROLES[u.role]}</TableCell>
            <TableCell>{formatDate(u.createdAt)}</TableCell>
            <TableCell><Chip size="small" variant="outlined" color={u.isActive ? 'success' : 'default'} label={u.isActive ? 'Aktif' : 'Nonaktif'} /></TableCell>
            <TableCell align="right">{u.role !== 'admin' && <Button size="small" color={u.isActive ? 'error' : 'primary'} onClick={() => toggle(u)}>{u.isActive ? 'Nonaktifkan' : 'Aktifkan'}</Button>}</TableCell>
          </TableRow>
        ))}
        {items && !items.length && <EmptyRow columns={COLUMNS.length} text="Tidak ada pengguna" />}
      </DataTable>
    </Box>
  )
}
