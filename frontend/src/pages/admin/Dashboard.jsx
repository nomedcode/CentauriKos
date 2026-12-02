import { Box, Container } from '@mui/material'
import { rupiah, useApi } from '../../api'
import { ErrorBox, gridCols, PageTitle, StatCard } from '../../components/Common'
import { StatGridSkeleton } from '../../components/Skeletons'

export default function AdminDashboard() {
  const { data, loading, error } = useApi('admin/stats.php')
  return (
    <Container sx={{ py: 4 }}>
      <PageTitle title="Dashboard Admin" />
      <ErrorBox message={error} />
      {loading && <StatGridSkeleton count={8} cols={[1, 2, 4]} />}
      {data && (
        <Box sx={gridCols(1, 2, 4)}>
          <StatCard icon="home_work" label="Pemilik kos" value={data.owners} />
          <StatCard icon="person_search" label="Pencari kos" value={data.seekers} />
          <StatCard icon="apartment" label="Kos aktif" value={data.kos} />
          <StatCard icon="receipt_long" label="Booking lunas" value={data.paid_bookings} />
          <StatCard icon="payments" label="Total transaksi" value={rupiah(data.gmv)} />
          <StatCard icon="savings" label="Pendapatan platform fee" value={rupiah(data.fee_revenue)} />
          <StatCard icon="pending_actions" label="Penarikan menunggu" value={data.pending_withdrawals} />
          <StatCard icon="account_balance" label="Nominal penarikan menunggu" value={rupiah(data.pending_withdrawal_amount)} />
        </Box>
      )}
    </Container>
  )
}
