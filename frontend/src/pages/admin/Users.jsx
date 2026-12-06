import { Box, Button, Chip, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField } from '@mui/material'
import { formatDate, post, usePagedApi, useUrlFilters } from '../../api'
import { TablePaging } from '../../components/Paging'
import { useToast } from '../../components/Toast'
import { ErrorBox, PageTitle, UserAvatar } from '../../components/Common'
import { SkeletonRows } from '../../components/Skeletons'

const ROLES = { seeker: 'Pencari', owner: 'Pemilik', admin: 'Admin' }

const PAGE_SIZE = 20

export default function Users() {
  const toast = useToast()
  const [filters, setFilter] = useUrlFilters()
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
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
        <TextField label="Cari nama atau email" defaultValue={filters.q || ''} onKeyDown={(e) => e.key === 'Enter' && setFilter('q', e.target.value)} sx={{ maxWidth: { sm: 320 } }} />
        <TextField select label="Peran" value={filters.role || ''} onChange={(e) => setFilter('role', e.target.value)} sx={{ maxWidth: { sm: 200 } }}>
          <MenuItem value="">Semua</MenuItem>
          {Object.entries(ROLES).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
        </TextField>
      </Stack>
      <ErrorBox message={error} />
      {(
        <TableContainer component={Paper} variant="outlined">
          <Table size="small" sx={{ opacity: loading ? 0.6 : 1, transition: 'opacity .15s' }}>
            <TableHead>
              <TableRow>
                <TableCell>Nama</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>No. HP</TableCell>
                <TableCell>Peran</TableCell>
                <TableCell>Bergabung</TableCell>
                <TableCell>Status</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {!items && <SkeletonRows columns={7} />}
              {(items || []).map((u) => (
                <TableRow key={u.id}>
                  <TableCell><Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}><UserAvatar name={u.name} src={u.avatar} size={28} /><span>{u.name}</span></Stack></TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>{u.phone}</TableCell>
                  <TableCell>{ROLES[u.role]}</TableCell>
                  <TableCell>{formatDate(u.createdAt)}</TableCell>
                  <TableCell><Chip size="small" variant="outlined" color={u.isActive ? 'success' : 'default'} label={u.isActive ? 'Aktif' : 'Nonaktif'} /></TableCell>
                  <TableCell align="right">{u.role !== 'admin' && <Button size="small" color={u.isActive ? 'error' : 'primary'} onClick={() => toggle(u)}>{u.isActive ? 'Nonaktifkan' : 'Aktifkan'}</Button>}</TableCell>
                </TableRow>
              ))}
              {items && !items.length && <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>Tidak ada pengguna</TableCell></TableRow>}
            </TableBody>
          </Table>
          <TablePaging total={total} page={page} limit={limit} onChange={setPage} />
        </TableContainer>
      )}
    </Box>
  )
}
