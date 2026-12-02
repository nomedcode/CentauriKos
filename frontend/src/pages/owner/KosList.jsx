import { Link as RouterLink } from 'react-router-dom'
import { Box, Button, Card, CardActions, CardContent, Chip, Container, Skeleton, Stack, Typography } from '@mui/material'
import { KOS_TYPES, post, rupiah, useApi } from '../../api'
import { useToast } from '../../components/Toast'
import { Empty, ErrorBox, gridCols, PageTitle } from '../../components/Common'
import { Block, Text } from '../../components/Skeletons'
import { Photo } from '../../components/KosCard'

const STATUS = { active: ['Aktif', 'success'], inactive: ['Nonaktif', 'default'], suspended: ['Ditangguhkan', 'error'] }

export default function KosList() {
  const toast = useToast()
  const { data, loading, error, reload } = useApi('owner/properties/list.php')

  const remove = async (k) => {
    if (!window.confirm(`Hapus ${k.name}?`)) return
    try {
      await post('owner/properties/delete.php', { id: k.id })
      toast('Kos dihapus')
      reload()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  return (
    <Container sx={{ py: 4 }}>
      <PageTitle title="Kos Saya" action={<Button variant="contained" component={RouterLink} to="/owner/properties/new">Tambah Kos</Button>} />
      <ErrorBox message={error} />
      {loading ? (
        <Box sx={gridCols(1, 2, 3)}>
          {[0, 1, 2].map((i) => (
            <Card key={i} sx={{ display: 'flex', flexDirection: 'column' }}>
              <Skeleton variant="rectangular" height={160} />
              <CardContent sx={{ flex: 1 }}>
                <Stack direction="row" spacing={1} sx={{ mb: 1 }}><Block width={60} height={24} /><Block width={60} height={24} /></Stack>
                <Text width="60%" />
                <Text variant="body2" width="35%" />
                <Text variant="body2" width="55%" sx={{ mt: 1 }} />
                <Text variant="body2" width="50%" />
              </CardContent>
              <CardActions><Block width={180} height={30} /></CardActions>
            </Card>
          ))}
        </Box>
      ) : data?.length ? (
        <Box sx={gridCols(1, 2, 3)}>
          {data.map((k) => (
            <Card key={k.id} sx={{ display: 'flex', flexDirection: 'column' }}>
              <Photo src={k.cover} height={160} />
              <CardContent sx={{ flex: 1 }}>
                <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
                  <Chip size="small" variant="outlined" label={KOS_TYPES[k.type]} />
                  <Chip size="small" variant="outlined" label={STATUS[k.status][0]} color={STATUS[k.status][1]} />
                  {k.pending_bookings > 0 && <Chip size="small" color="warning" label={`${k.pending_bookings} pengajuan`} />}
                </Stack>
                <Typography sx={{ fontWeight: 500 }}>{k.name}</Typography>
                <Typography variant="body2" color="text.secondary">{k.city}</Typography>
                <Typography variant="body2" sx={{ mt: 1 }}>Terisi {k.occupied_units} / {k.total_units} kamar</Typography>
                <Typography variant="body2" color="text.secondary">{k.min_price ? `Mulai ${rupiah(k.min_price)}/bulan` : 'Belum ada tipe kamar'}</Typography>
              </CardContent>
              <CardActions>
                <Button component={RouterLink} to={`/owner/properties/${k.id}`}>Kelola</Button>
                <Button component={RouterLink} to={`/properties/${k.id}`}>Lihat</Button>
                <Button color="error" sx={{ ml: 'auto' }} onClick={() => remove(k)}>Hapus</Button>
              </CardActions>
            </Card>
          ))}
        </Box>
      ) : <Empty icon="apartment" text="Kamu belum menambahkan kos. Mulai dengan menekan Tambah Kos." />}
    </Container>
  )
}
