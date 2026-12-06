import { Link as RouterLink } from 'react-router-dom'
import { Box, Card, CardActionArea, Container, Skeleton, Stack, Typography } from '@mui/material'
import { formatDate, rupiah, useInfiniteApi } from '../../api'
import { BookingStatus, Empty, ErrorBox, PageTitle } from '../../components/Common'
import { Text } from '../../components/Skeletons'
import { Photo } from '../../components/KosCard'

const PAGE_SIZE = 10

function BookingCardSkeleton() {
  return (
    <Card sx={{ display: 'flex' }}>
      <Skeleton variant="rectangular" sx={{ width: { xs: 100, sm: 160 }, height: 'auto', flexShrink: 0 }} />
      <Box sx={{ p: 2, flex: 1 }}>
        <Text variant="caption" width={120} />
        <Text width="60%" />
        <Text variant="body2" width="75%" />
        <Text width={120} sx={{ mt: 1 }} />
      </Box>
    </Card>
  )
}

export default function Bookings() {
  const list = useInfiniteApi('bookings/list', {}, PAGE_SIZE)
  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <PageTitle title="Booking Saya" />
      <ErrorBox message={list.error} />
      {list.initialLoading ? (
        <Stack spacing={2}>
          {[0, 1, 2].map((i) => <BookingCardSkeleton key={i} />)}
        </Stack>
      ) : list.items.length ? (
        <Stack spacing={2}>
          {list.items.map((b) => (
            <Card key={b.id}>
              <CardActionArea component={RouterLink} to={`/bookings/${b.id}`} sx={{ display: 'flex', alignItems: 'stretch', justifyContent: 'flex-start' }}>
                <Box sx={{ width: { xs: 100, sm: 160 }, flexShrink: 0 }}><Photo src={b.cover} height="100%" /></Box>
                <Box sx={{ p: 2, flex: 1, minWidth: 0 }}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                    <Typography variant="caption" color="text.secondary">{b.code}</Typography>
                    <BookingStatus status={b.status} />
                  </Stack>
                  <Typography sx={{ fontWeight: 500 }} noWrap>{b.kosName}</Typography>
                  <Typography variant="body2" color="text.secondary">{b.roomName} · {b.months} bulan · mulai {formatDate(b.startDate)}</Typography>
                  <Typography sx={{ fontWeight: 700, mt: 1 }}>{rupiah(b.total)}</Typography>
                </Box>
              </CardActionArea>
            </Card>
          ))}
          {list.loading && <BookingCardSkeleton />}
          <Box ref={list.sentinelRef} sx={{ py: 1, textAlign: 'center', color: 'text.secondary' }}>
            {!list.loading && !list.hasMore && list.pages > 1 && <Typography variant="body2">Semua booking sudah ditampilkan</Typography>}
          </Box>
        </Stack>
      ) : <Empty icon="receipt_long" text="Belum ada booking" />}
    </Container>
  )
}
