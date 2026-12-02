import { Box, Container } from '@mui/material'
import { useApi } from '../../api'
import KosCard from '../../components/KosCard'
import { Empty, ErrorBox, gridCols, Loading, PageTitle } from '../../components/Common'

export default function Favorites() {
  const { data, loading, error } = useApi('favorites/list.php')
  return (
    <Container sx={{ py: 4 }}>
      <PageTitle title="Kos Favorit" />
      <ErrorBox message={error} />
      {loading ? <Loading /> : data?.length ? (
        <Box sx={gridCols(1, 2, 3, 4)}>{data.map((k) => <KosCard key={k.id} kos={k} />)}</Box>
      ) : <Empty icon="favorite_border" text="Belum ada kos favorit" />}
    </Container>
  )
}
