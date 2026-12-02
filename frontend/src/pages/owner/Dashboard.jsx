import { Link as RouterLink } from 'react-router-dom'
import { Box, Button, Container, Paper, Stack, Typography } from '@mui/material'
import { rupiah, useApi } from '../../api'
import { useAuth } from '../../auth'
import { ErrorBox, gridCols, PageTitle, StatCard } from '../../components/Common'
import { StatGridSkeleton } from '../../components/Skeletons'

export default function OwnerDashboard() {
  const { user } = useAuth()
  const { data, loading, error } = useApi('owner/stats.php')
  return (
    <Container sx={{ py: 4 }}>
      <PageTitle title={`Halo, ${user.name}`} subtitle="Ringkasan usaha kos Anda" action={<Button variant="contained" component={RouterLink} to="/owner/properties/new">Tambah Kos</Button>} />
      <ErrorBox message={error} />
      {loading && <StatGridSkeleton count={6} cols={[1, 2, 3]} />}
      {data && (
        <>
          <Box sx={gridCols(1, 2, 3)}>
            <StatCard icon="apartment" label="Jumlah kos" value={data.kos_count} />
            <StatCard icon="meeting_room" label="Kamar terisi" value={`${data.occupied_units} / ${data.total_units}`} />
            <StatCard icon="pending_actions" label="Menunggu persetujuan" value={data.pending_bookings} />
            <StatCard icon="payments" label="Total pendapatan" value={rupiah(data.earned)} />
            <StatCard icon="account_balance_wallet" label="Saldo tersedia" value={rupiah(data.balance)} />
            <StatCard icon="hourglass_top" label="Penarikan diproses" value={rupiah(data.pending_withdrawal)} />
          </Box>
          {data.pending_bookings > 0 && (
            <Paper variant="outlined" sx={{ p: 2.5, mt: 3 }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography>Ada {data.pending_bookings} pengajuan sewa yang menunggu persetujuan Anda.</Typography>
                <Button component={RouterLink} to="/owner/bookings?status=pending">Lihat</Button>
              </Stack>
            </Paper>
          )}
        </>
      )}
    </Container>
  )
}
