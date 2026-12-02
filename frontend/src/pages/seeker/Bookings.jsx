import { Link as RouterLink } from 'react-router-dom'
import { Box, Card, CardActionArea, Container, Stack, Typography } from '@mui/material'
import { formatDate, rupiah, useApi } from '../../api'
import { BookingStatus, Empty, ErrorBox, Loading, PageTitle } from '../../components/Common'
import { Photo } from '../../components/KosCard'

export default function Bookings() {
  const { data, loading, error } = useApi('bookings/list.php')
  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <PageTitle title="Booking Saya" />
      <ErrorBox message={error} />
      {loading ? <Loading /> : data?.length ? (
        <Stack spacing={2}>
          {data.map((b) => (
            <Card key={b.id}>
              <CardActionArea component={RouterLink} to={`/bookings/${b.id}`} sx={{ display: 'flex', alignItems: 'stretch', justifyContent: 'flex-start' }}>
                <Box sx={{ width: { xs: 100, sm: 160 }, flexShrink: 0 }}><Photo src={b.cover} height="100%" /></Box>
                <Box sx={{ p: 2, flex: 1, minWidth: 0 }}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                    <Typography variant="caption" color="text.secondary">{b.code}</Typography>
                    <BookingStatus status={b.status} />
                  </Stack>
                  <Typography sx={{ fontWeight: 500 }} noWrap>{b.kos_name}</Typography>
                  <Typography variant="body2" color="text.secondary">{b.room_name} · {b.months} bulan · mulai {formatDate(b.start_date)}</Typography>
                  <Typography sx={{ fontWeight: 700, mt: 1 }}>{rupiah(b.total)}</Typography>
                </Box>
              </CardActionArea>
            </Card>
          ))}
        </Stack>
      ) : <Empty icon="receipt_long" text="Belum ada booking" />}
    </Container>
  )
}
