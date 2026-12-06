import { Link as RouterLink } from 'react-router-dom'
import { Box, Button, Card, CardActions, CardContent, Chip, Skeleton, Stack, Typography } from '@mui/material'
import { KOS_TYPES, post, rupiah, usePagedApi } from '../../api'
import { PagePaging } from '../../components/Paging'
import { useToast } from '../../components/Toast'
import { Empty, ErrorBox, gridCols, PageTitle } from '../../components/Common'
import { Block, Text } from '../../components/Skeletons'
import { Photo } from '../../components/KosCard'

const STATUS = { active: ['Aktif', 'success'], inactive: ['Nonaktif', 'default'], suspended: ['Ditangguhkan', 'error'] }

const PAGE_SIZE = 12

export default function KosList() {
  const toast = useToast()
  const { items, page, pages, setPage, loading, error, reload } = usePagedApi('owner/properties/list', {}, PAGE_SIZE)

  const remove = async (k) => {
    if (!window.confirm(`Hapus ${k.name}?`)) return
    try {
      await post('owner/properties/delete', { id: k.id })
      toast('Kos dihapus')
      reload()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  return (
    <Box>
      <PageTitle title="Kos Saya" action={<Button variant="contained" component={RouterLink} to="/console/owner/properties/new">Tambah Kos</Button>} />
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
      ) : items?.length ? (
        <>
          <Box sx={gridCols(1, 2, 3)}>
            {items.map((k) => (
              <Card key={k.id} sx={{ display: 'flex', flexDirection: 'column' }}>
                <Photo src={k.cover} height={160} />
                <CardContent sx={{ flex: 1 }}>
                  <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
                    <Chip size="small" variant="outlined" label={KOS_TYPES[k.type]} />
                    <Chip size="small" variant="outlined" label={STATUS[k.status][0]} color={STATUS[k.status][1]} />
                    {k.pendingBookings > 0 && <Chip size="small" color="warning" label={`${k.pendingBookings} pengajuan`} />}
                  </Stack>
                  <Typography sx={{ fontWeight: 500 }}>{k.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{k.city}</Typography>
                  <Typography variant="body2" sx={{ mt: 1 }}>Terisi {k.occupiedUnits} / {k.totalUnits} kamar</Typography>
                  <Typography variant="body2" color="text.secondary">{k.minPrice ? `Mulai ${rupiah(k.minPrice)}/bulan` : 'Belum ada tipe kamar'}</Typography>
                </CardContent>
                <CardActions>
                  <Button component={RouterLink} to={`/console/owner/properties/${k.id}`}>Kelola</Button>
                  <Button component={RouterLink} to={`/properties/${k.id}`}>Lihat</Button>
                  <Button color="error" sx={{ ml: 'auto' }} onClick={() => remove(k)}>Hapus</Button>
                </CardActions>
              </Card>
            ))}
          </Box>
          <PagePaging page={page} pages={pages} onChange={setPage} />
        </>
      ) : <Empty icon="apartment" text="Kamu belum menambahkan kos. Mulai dengan menekan Tambah Kos." />}
    </Box>
  )
}
