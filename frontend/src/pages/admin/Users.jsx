import { useState } from 'react'
import { Button, Chip, Container, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField } from '@mui/material'
import { formatDate, post, useApi } from '../../api'
import { useToast } from '../../components/Toast'
import { ErrorBox, PageTitle, UserAvatar } from '../../components/Common'
import { SkeletonRows } from '../../components/Skeletons'

const ROLES = { seeker: 'Pencari', owner: 'Pemilik', admin: 'Admin' }

export default function Users() {
  const toast = useToast()
  const [filters, setFilters] = useState({ role: '', q: '' })
  const { data, loading, error, reload } = useApi('admin/users/list.php', filters)

  const toggle = async (u) => {
    try {
      await post('admin/users/toggle.php', { id: u.id })
      toast(u.is_active ? 'Akun dinonaktifkan' : 'Akun diaktifkan')
      reload()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  return (
    <Container sx={{ py: 4 }}>
      <PageTitle title="Pengguna" />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
        <TextField label="Cari nama atau email" onKeyDown={(e) => e.key === 'Enter' && setFilters({ ...filters, q: e.target.value })} sx={{ maxWidth: { sm: 320 } }} />
        <TextField select label="Peran" value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value })} sx={{ maxWidth: { sm: 200 } }}>
          <MenuItem value="">Semua</MenuItem>
          {Object.entries(ROLES).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
        </TextField>
      </Stack>
      <ErrorBox message={error} />
      {(
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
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
              {!data && <SkeletonRows columns={7} />}
              {(data || []).map((u) => (
                <TableRow key={u.id}>
                  <TableCell><Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}><UserAvatar name={u.name} src={u.avatar} size={28} /><span>{u.name}</span></Stack></TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>{u.phone}</TableCell>
                  <TableCell>{ROLES[u.role]}</TableCell>
                  <TableCell>{formatDate(u.created_at)}</TableCell>
                  <TableCell><Chip size="small" variant="outlined" color={u.is_active ? 'success' : 'default'} label={u.is_active ? 'Aktif' : 'Nonaktif'} /></TableCell>
                  <TableCell align="right">{u.role !== 'admin' && <Button size="small" color={u.is_active ? 'error' : 'primary'} onClick={() => toggle(u)}>{u.is_active ? 'Nonaktifkan' : 'Aktifkan'}</Button>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Container>
  )
}
