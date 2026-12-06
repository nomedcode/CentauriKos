import { Box, Container, Typography } from '@mui/material'
import { useInfiniteApi } from '../../api'
import KosCard from '../../components/KosCard'
import { Empty, ErrorBox, kosGrid, PageTitle } from '../../components/Common'
import { KosCardSkeleton, KosGridSkeleton } from '../../components/Skeletons'

const PAGE_SIZE = 12

export default function Favorites() {
  const list = useInfiniteApi('favorites/list', {}, PAGE_SIZE)
  return (
    <Container sx={{ py: 4 }}>
      <PageTitle title="Kos Favorit" />
      <ErrorBox message={list.error} />
      {list.initialLoading ? <KosGridSkeleton count={8} /> : list.items.length ? (
        <>
          <Box sx={kosGrid}>
            {list.items.map((k) => <KosCard key={k.id} kos={k} />)}
            {list.loading && Array.from({ length: Math.min(PAGE_SIZE, list.total - list.items.length) }, (_, i) => <KosCardSkeleton key={i} />)}
          </Box>
          <Box ref={list.sentinelRef} sx={{ py: 3, textAlign: 'center', color: 'text.secondary' }}>
            {!list.loading && !list.hasMore && list.pages > 1 && <Typography variant="body2">Semua favorit sudah ditampilkan</Typography>}
          </Box>
        </>
      ) : <Empty icon="favorite_border" text="Belum ada kos favorit" />}
    </Container>
  )
}
