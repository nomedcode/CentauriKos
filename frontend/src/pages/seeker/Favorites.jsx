import { Box, Container } from '@mui/material'
import { useApi } from '../../api'
import KosCard from '../../components/KosCard'
import { Empty, ErrorBox, kosGrid, PageTitle } from '../../components/Common'
import { KosGridSkeleton } from '../../components/Skeletons'

export default function Favorites() {
  const { data, loading, error } = useApi('favorites/list.php')
  return (
    <Container sx={{ py: 4 }}>
      <PageTitle title="Kos Favorit" />
      <ErrorBox message={error} />
      {loading ? <KosGridSkeleton count={8} /> : data?.length ? (
        <Box sx={kosGrid}>{data.map((k) => <KosCard key={k.id} kos={k} />)}</Box>
      ) : <Empty icon="favorite_border" text="Belum ada kos favorit" />}
    </Container>
  )
}
