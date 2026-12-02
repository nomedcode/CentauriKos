import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Button, Chip, Container, Link, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField } from '@mui/material'
import { formatDate, KOS_TYPES, post, useApi } from '../../api'
import { useToast } from '../../components/Toast'
import { ErrorBox, PageTitle } from '../../components/Common'
import { SkeletonRows } from '../../components/Skeletons'

const STATUS = { active: ['Aktif', 'success'], inactive: ['Nonaktif', 'default'], suspended: ['Ditangguhkan', 'error'] }

export default function KosAdmin() {
  const toast = useToast()
  const [q, setQ] = useState('')
  const { data, loading, error, reload } = useApi('admin/properties/list.php', { q })

  const setStatus = async (k, status) => {
    try {
      await post('admin/properties/status.php', { id: k.id, status })
      toast(status === 'suspended' ? 'Kos ditangguhkan' : 'Kos diaktifkan')
      reload()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  return (
    <Container sx={{ py: 4 }}>
      <PageTitle title="Kos" />
      <TextField label="Cari nama kos, kota, atau pemilik" onKeyDown={(e) => e.key === 'Enter' && setQ(e.target.value)} sx={{ maxWidth: 360, mb: 2 }} />
      <ErrorBox message={error} />
      {(
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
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
              {!data && <SkeletonRows columns={8} />}
              {(data || []).map((k) => (
                <TableRow key={k.id}>
                  <TableCell><Link component={RouterLink} to={`/properties/${k.id}`}>{k.name}</Link></TableCell>
                  <TableCell>{KOS_TYPES[k.type]}</TableCell>
                  <TableCell>{k.city}</TableCell>
                  <TableCell>{k.owner_name}<br /><small>{k.owner_email}</small></TableCell>
                  <TableCell align="right">{k.paid_bookings}</TableCell>
                  <TableCell>{formatDate(k.created_at)}</TableCell>
                  <TableCell><Chip size="small" variant="outlined" label={STATUS[k.status][0]} color={STATUS[k.status][1]} /></TableCell>
                  <TableCell align="right">
                    {k.status === 'suspended'
                      ? <Button size="small" onClick={() => setStatus(k, 'active')}>Aktifkan</Button>
                      : <Button size="small" color="error" onClick={() => setStatus(k, 'suspended')}>Tangguhkan</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Container>
  )
}
