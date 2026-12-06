import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import { Box, Button, Container, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import Navbar from './components/Navbar'
import PanelLayout, { panelFor } from './components/PanelLayout'
import Footer from './components/Footer'
import AuthDialog from './components/AuthDialog'
import { PageSkeleton } from './components/Skeletons'
import { homeFor, RequireRole, useAuth } from './auth'
import Home from './pages/Home'
import Search from './pages/Search'
import KosDetail from './pages/KosDetail'
import Profile from './pages/Profile'
import BookingDetail from './pages/BookingDetail'
import BookingTable from './pages/BookingTable'
import Favorites from './pages/seeker/Favorites'
import Bookings from './pages/seeker/Bookings'
import OwnerDashboard from './pages/owner/Dashboard'
import KosList from './pages/owner/KosList'
import KosCreate from './pages/owner/KosCreate'
import KosManage, { KosInfo, KosOverview, KosPhotos } from './pages/owner/KosManage'
import { KosRooms, RoomForm } from './pages/owner/KosRooms'
import Balance, { BankForm, WithdrawForm, WithdrawHistory } from './pages/owner/Balance'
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

function AuthRoute({ mode }) {
  const { user, openAuth } = useAuth()
  const [params] = useSearchParams()
  const { state } = useLocation()
  useEffect(() => {
    if (user === null) openAuth(mode, { role: params.get('role') || undefined, from: state?.from })
  }, [user])
  if (user === undefined) return <PageSkeleton />
  return <Navigate to={user ? homeFor(user) : '/'} replace />
}

const CONSOLE = '/console'
const isConsolePath = (pathname) => pathname === CONSOLE || pathname.startsWith(CONSOLE + '/')

/** Pages under /console get the panel layout (sidebar); everything else the public navbar and footer. */
function Shell({ children }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const panel = panelFor(user?.role)
  if (isConsolePath(pathname)) {
    if (panel) return <PanelLayout panel={panel}>{children}</PanelLayout>
    // Still checking the session: avoid flashing the public navbar before the panel appears.
    if (user === undefined) return children
  }
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <Box sx={{ flex: 1 }}>{children}</Box>
      <Footer />
    </Box>
  )
}

/**
 * Profile and booking detail exist on both sides: owners and admins use /console/..., seekers the public path.
 * Sends each user to their side. Render inside RequireRole, so the user is known.
 */
function SharedPage({ inConsole, children }) {
  const { user } = useAuth()
  const { pathname, search } = useLocation()
  const hasPanel = Boolean(panelFor(user?.role))
  if (inConsole && !hasPanel) return <Navigate to={pathname.slice(CONSOLE.length) + search} replace />
  if (!inConsole && hasPanel) return <Navigate to={CONSOLE + pathname + search} replace />
  return children
}

/** /console itself opens the dashboard of the user's panel. */
function ConsoleHome() {
  const { user } = useAuth()
  return <Navigate to={homeFor(user)} replace />
}

/** Old panel URLs (/owner/..., /admin/...) moved under /console. */
function MovedToConsole() {
  const { pathname, search } = useLocation()
  return <Navigate to={CONSOLE + pathname + search} replace />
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
      <AuthDialog />
      <Shell>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/properties/:id" element={<KosDetail />} />
          <Route path="/login" element={<AuthRoute mode="login" />} />
          <Route path="/register" element={<AuthRoute mode="register" />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/profile" element={role(null, <SharedPage><Profile /></SharedPage>)} />
          <Route path="/bookings/:id" element={role(null, <SharedPage><BookingDetail /></SharedPage>)} />

          <Route path="/favorites" element={role(['seeker'], <Favorites />)} />
          <Route path="/bookings" element={role(['seeker'], <Bookings />)} />

          {/* Console: the owner and admin panels */}
          <Route path="/console" element={<RequireRole roles={['owner', 'admin']}><ConsoleHome /></RequireRole>} />
          <Route path="/console/profile" element={role(null, <SharedPage inConsole><Profile /></SharedPage>)} />
          <Route path="/console/bookings/:id" element={role(null, <SharedPage inConsole><BookingDetail /></SharedPage>)} />

          <Route path="/console/owner" element={role(['owner'], <OwnerDashboard />)} />
          <Route path="/console/owner/properties" element={role(['owner'], <KosList />)} />
          <Route path="/console/owner/properties/new" element={role(['owner'], <KosCreate />)} />
          <Route path="/console/owner/properties/:id" element={role(['owner'], <KosManage />)}>
            <Route index element={<KosOverview />} />
            <Route path="info" element={<KosInfo />} />
            <Route path="photos" element={<KosPhotos />} />
            <Route path="rooms" element={<KosRooms />} />
            <Route path="rooms/new" element={<RoomForm key="new" />} />
            <Route path="rooms/:roomId" element={<RoomForm />} />
          </Route>
          <Route path="/console/owner/bookings" element={role(['owner'], <BookingTable title="Booking Masuk" />)} />
          <Route path="/console/owner/balance" element={role(['owner'], <Balance />)}>
            <Route index element={<WithdrawHistory />} />
            <Route path="withdraw" element={<WithdrawForm />} />
            <Route path="bank" element={<BankForm />} />
          </Route>

          <Route path="/console/admin" element={role(['admin'], <AdminDashboard />)} />
          <Route path="/console/admin/users" element={role(['admin'], <Users />)} />
          <Route path="/console/admin/properties" element={role(['admin'], <KosAdmin />)} />
          <Route path="/console/admin/transactions" element={role(['admin'], <BookingTable title="Transaksi" admin />)} />
          <Route path="/console/admin/withdrawals" element={role(['admin'], <Withdrawals />)} />
          <Route path="/console/admin/facilities" element={role(['admin'], <Facilities />)} />
          <Route path="/console/admin/settings" element={role(['admin'], <Settings />)} />

          <Route path="/owner/*" element={<MovedToConsole />} />
          <Route path="/admin/*" element={<MovedToConsole />} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Shell>
    </Box>
  )
}
