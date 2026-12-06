import { Link as RouterLink } from 'react-router-dom'
import { Box, Button, Chip, Link, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField } from '@mui/material'
import { formatDate, KOS_TYPES, post, usePagedApi, useUrlFilters } from '../../api'
import { TablePaging } from '../../components/Paging'
import { useToast } from '../../components/Toast'
import { ErrorBox, PageTitle } from '../../components/Common'
import { SkeletonRows } from '../../components/Skeletons'

const STATUS = { active: ['Aktif', 'success'], inactive: ['Nonaktif', 'default'], suspended: ['Ditangguhkan', 'error'] }

const PAGE_SIZE = 20

export default function KosAdmin() {
  const toast = useToast()
  const [filters, setFilter] = useUrlFilters()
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
      <TextField label="Cari nama kos, kota, atau pemilik" defaultValue={filters.q || ''} onKeyDown={(e) => e.key === 'Enter' && setFilter('q', e.target.value)} sx={{ maxWidth: 360, mb: 2 }} />
      <ErrorBox message={error} />
      {(
        <TableContainer component={Paper} variant="outlined">
          <Table size="small" sx={{ opacity: loading ? 0.6 : 1, transition: 'opacity .15s' }}>
            <TableHead>
              <TableRow>
                <TableCell>Nama</TableCell>
                <TableCell>Tipe</TableCell>
                <TableCell>Kota</TableCell>
                <TableCell>Pemilik</TableCell>
                <TableCell align="right">Booking lunas</TableCell>
                <TableCell>Dibuat</TableCell>
                <TableCell>Status</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {!items && <SkeletonRows columns={8} />}
              {(items || []).map((k) => (
                <TableRow key={k.id}>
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
              {items && !items.length && <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary' }}>Tidak ada kos</TableCell></TableRow>}
            </TableBody>
          </Table>
          <TablePaging total={total} page={page} limit={limit} onChange={setPage} />
        </TableContainer>
      )}
    </Box>
  )
}
