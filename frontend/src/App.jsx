import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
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
import { Privacy, Terms } from './pages/Legal'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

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
      <ScrollToTop />
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/search" element={<Search />} />
        <Route path="/properties/:id" element={<KosDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/profile" element={role(null, <Profile />)} />
        <Route path="/bookings/:id" element={role(null, <BookingDetail />)} />

        <Route path="/favorites" element={role(['seeker'], <Favorites />)} />
        <Route path="/bookings" element={role(['seeker'], <Bookings />)} />

        <Route path="/owner" element={role(['owner'], <OwnerDashboard />)} />
        <Route path="/owner/properties" element={role(['owner'], <KosList />)} />
        <Route path="/owner/properties/new" element={role(['owner'], <KosForm key="new" />)} />
        <Route path="/owner/properties/:id" element={role(['owner'], <KosForm />)} />
        <Route path="/owner/bookings" element={role(['owner'], <BookingTable title="Booking Masuk" />)} />
        <Route path="/owner/balance" element={role(['owner'], <Balance />)} />

        <Route path="/admin" element={role(['admin'], <AdminDashboard />)} />
        <Route path="/admin/users" element={role(['admin'], <Users />)} />
        <Route path="/admin/properties" element={role(['admin'], <KosAdmin />)} />
        <Route path="/admin/transactions" element={role(['admin'], <BookingTable title="Transaksi" admin />)} />
        <Route path="/admin/withdrawals" element={role(['admin'], <Withdrawals />)} />
        <Route path="/admin/facilities" element={role(['admin'], <Facilities />)} />
        <Route path="/admin/settings" element={role(['admin'], <Settings />)} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Box>
  )
}
