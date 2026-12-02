import { Route, Routes } from 'react-router-dom'
import { Box, Button, Container, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import Navbar from './components/Navbar'
import { RequireRole } from './auth'
import Home from './pages/Home'
import Search from './pages/Search'
import KosDetail from './pages/KosDetail'
import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'
import BookingDetail from './pages/BookingDetail'
import BookingTable from './pages/BookingTable'
import Favorites from './pages/seeker/Favorites'
import Bookings from './pages/seeker/Bookings'
import OwnerDashboard from './pages/owner/Dashboard'
import KosList from './pages/owner/KosList'
import KosForm from './pages/owner/KosForm'
import Balance from './pages/owner/Balance'
import AdminDashboard from './pages/admin/Dashboard'
import Users from './pages/admin/Users'
import KosAdmin from './pages/admin/KosAdmin'
import Withdrawals from './pages/admin/Withdrawals'
import Facilities from './pages/admin/Facilities'
import Settings from './pages/admin/Settings'

const role = (roles, el) => <RequireRole roles={roles}>{el}</RequireRole>

function NotFound() {
  return (
    <Container sx={{ py: 10, textAlign: 'center' }}>
      <Typography variant="h4" sx={{ mb: 1 }}>Halaman tidak ditemukan</Typography>
      <Button component={RouterLink} to="/">Kembali ke beranda</Button>
    </Container>
  )
}

export default function App() {
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/cari" element={<Search />} />
        <Route path="/kos/:id" element={<KosDetail />} />
        <Route path="/masuk" element={<Login />} />
        <Route path="/daftar" element={<Register />} />
        <Route path="/profil" element={role(null, <Profile />)} />
        <Route path="/booking/:id" element={role(null, <BookingDetail />)} />

        <Route path="/favorit" element={role(['seeker'], <Favorites />)} />
        <Route path="/booking" element={role(['seeker'], <Bookings />)} />

        <Route path="/pemilik" element={role(['owner'], <OwnerDashboard />)} />
        <Route path="/pemilik/kos" element={role(['owner'], <KosList />)} />
        <Route path="/pemilik/kos/baru" element={role(['owner'], <KosForm key="new" />)} />
        <Route path="/pemilik/kos/:id" element={role(['owner'], <KosForm />)} />
        <Route path="/pemilik/booking" element={role(['owner'], <BookingTable title="Booking Masuk" />)} />
        <Route path="/pemilik/saldo" element={role(['owner'], <Balance />)} />

        <Route path="/admin" element={role(['admin'], <AdminDashboard />)} />
        <Route path="/admin/pengguna" element={role(['admin'], <Users />)} />
        <Route path="/admin/kos" element={role(['admin'], <KosAdmin />)} />
        <Route path="/admin/transaksi" element={role(['admin'], <BookingTable title="Transaksi" admin />)} />
        <Route path="/admin/penarikan" element={role(['admin'], <Withdrawals />)} />
        <Route path="/admin/fasilitas" element={role(['admin'], <Facilities />)} />
        <Route path="/admin/pengaturan" element={role(['admin'], <Settings />)} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Box>
  )
}
