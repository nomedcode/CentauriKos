import { useState } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom'
import { AppBar, Box, Divider, Drawer, Icon, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Menu, MenuItem, Stack, Toolbar, Tooltip, Typography } from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { useAuth } from '../auth'
import { CONTACT } from '../pages/Legal'
import { UserAvatar } from './Common'

const EXPANDED = 216
const COLLAPSED = 56
const TOPBAR = 48
const STORAGE_KEY = 'panelSidebar'

// Sidebar entries: a link `{ to, label, icon }`, or a group `{ group, items }`.
// `match(pathname)` overrides the default "this path or below" active rule.
export const OWNER_NAV = [
  { to: '/console/owner', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/console/owner/properties', label: 'Kos Saya', icon: 'apartment', match: (p) => p.startsWith('/console/owner/properties') && !p.startsWith('/console/owner/properties/new') },
  { to: '/console/owner/properties/new', label: 'Tambah Kos', icon: 'add_home' },
  { to: '/console/owner/bookings', label: 'Booking Masuk', icon: 'event_note' },
  { to: '/console/owner/balance', label: 'Saldo & Penarikan', icon: 'account_balance_wallet' },
]

export const ADMIN_NAV = [
  { to: '/console/admin', label: 'Dashboard', icon: 'dashboard', end: true },
  { group: 'Kelola', items: [
    { to: '/console/admin/users', label: 'Pengguna', icon: 'group' },
    { to: '/console/admin/properties', label: 'Kos', icon: 'apartment' },
    { to: '/console/admin/facilities', label: 'Fasilitas', icon: 'category' },
  ] },
  { group: 'Keuangan', items: [
    { to: '/console/admin/transactions', label: 'Transaksi', icon: 'receipt_long' },
    { to: '/console/admin/withdrawals', label: 'Penarikan', icon: 'payments' },
  ] },
  { to: '/console/admin/settings', label: 'Pengaturan', icon: 'settings' },
]

const PANELS = {
  owner: { nav: OWNER_NAV, title: 'Panel Pemilik' },
  admin: { nav: ADMIN_NAV, title: 'Panel Admin' },
}

/** The panel (nav + title) for a role, or null for roles without one. */
export const panelFor = (role) => PANELS[role] || null

function isActive(item, pathname) {
  if (item.match) return item.match(pathname)
  if (item.end) return pathname === item.to
  return pathname === item.to || pathname.startsWith(item.to + '/')
}

function NavItem({ item, collapsed, onNavigate }) {
  const { pathname } = useLocation()
  const active = isActive(item, pathname)
  const button = (
    <ListItemButton
      component={RouterLink}
      to={item.to}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      sx={{
        mx: 0.75,
        my: 0.25,
        px: 1.25,
        py: 0.5,
        minHeight: 36,
        borderRadius: 1,
        justifyContent: collapsed ? 'center' : 'flex-start',
        ...(active && { bgcolor: 'grey.100', '& .MuiListItemText-primary': { fontWeight: 600 } }),
      }}
    >
      <ListItemIcon sx={{ minWidth: collapsed ? 0 : 32, color: active ? 'text.primary' : 'text.secondary' }}>
        <Icon fontSize="small">{item.icon}</Icon>
      </ListItemIcon>
      {!collapsed && <ListItemText primary={item.label} slotProps={{ primary: { noWrap: true, fontSize: 14 } }} />}
    </ListItemButton>
  )
  return collapsed ? <Tooltip title={item.label} placement="right">{button}</Tooltip> : button
}

function NavList({ nav, collapsed, onNavigate }) {
  return (
    <List dense disablePadding sx={{ py: 1 }}>
      {nav.map((entry) => entry.group ? (
        <Box key={entry.group}>
          {collapsed
            ? <Divider sx={{ my: 1, mx: 1.5 }} />
            : <Typography variant="overline" color="text.secondary" sx={{ display: 'block', px: 2, pt: 1.5, pb: 0.25, lineHeight: 1.6, fontSize: 11 }}>{entry.group}</Typography>}
          {entry.items.map((item) => <NavItem key={item.to} item={item} collapsed={collapsed} onNavigate={onNavigate} />)}
        </Box>
      ) : <NavItem key={entry.to} item={entry} collapsed={collapsed} onNavigate={onNavigate} />)}
    </List>
  )
}

function PanelFooter({ title }) {
  const links = [['/terms', 'Syarat & Ketentuan'], ['/privacy', 'Kebijakan Privasi'], [`mailto:${CONTACT}`, 'Hubungi kami']]
  return (
    <Stack component="footer" direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ px: { xs: 2, md: 3 }, py: 1.5, borderTop: 1, borderColor: 'divider', justifyContent: 'space-between', color: 'text.secondary' }}>
      <Typography variant="caption">© {new Date().getFullYear()} Centauri Kos · {title}</Typography>
      <Stack direction="row" spacing={2}>
        {links.map(([to, label]) => {
          const props = to.startsWith('mailto:') ? { component: 'a', href: to } : { component: RouterLink, to }
          return <Typography key={to} variant="caption" {...props} sx={{ color: 'inherit', textDecoration: 'none', '&:hover': { color: 'text.primary' } }}>{label}</Typography>
        })}
      </Stack>
    </Stack>
  )
}

function UserMenu() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [anchor, setAnchor] = useState(null)
  const go = (to) => { setAnchor(null); navigate(to) }
  const doLogout = async () => {
    setAnchor(null)
    navigate('/')
    await logout()
  }
  return (
    <>
      <IconButton size="small" onClick={(e) => setAnchor(e.currentTarget)} aria-label="Menu akun">
        <UserAvatar name={user.name} src={user.avatar} size={30} sx={{ bgcolor: '#fff', color: '#111' }} />
      </IconButton>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Box sx={{ px: 2, py: 1 }}>
          <Typography sx={{ fontWeight: 500 }}>{user.name}</Typography>
          <Typography variant="body2" color="text.secondary">{user.email}</Typography>
        </Box>
        <Divider />
        <MenuItem onClick={() => go('/console/profile')}>Profil</MenuItem>
        <MenuItem onClick={() => go('/')}>Lihat situs</MenuItem>
        <MenuItem onClick={doLogout}>Keluar</MenuItem>
      </Menu>
    </>
  )
}

// Back-office layout for owners and admins: slim top bar, collapsible sidebar, simple footer.
export default function PanelLayout({ panel, children }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(STORAGE_KEY) === 'collapsed')
  const [mobileOpen, setMobileOpen] = useState(false)
  const width = collapsed ? COLLAPSED : EXPANDED

  const toggleCollapsed = () => {
    const next = !collapsed
    setCollapsed(next)
    localStorage.setItem(STORAGE_KEY, next ? 'collapsed' : 'expanded')
  }

  const widthTransition = (theme) => theme.transitions.create('width', { duration: theme.transitions.duration.shorter })

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar position="fixed" elevation={0} sx={{ bgcolor: '#111', color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }}>
        <Toolbar variant="dense" sx={{ gap: 1, minHeight: TOPBAR }}>
          <IconButton edge="start" size="small" color="inherit" sx={{ display: { md: 'none' } }} onClick={() => setMobileOpen(true)} aria-label="Buka menu"><MenuIcon /></IconButton>
          <Box component={RouterLink} to="/" sx={{ color: 'inherit', textDecoration: 'none', display: 'flex', alignItems: 'baseline', gap: 1.5, minWidth: 0 }}>
            <Typography sx={{ fontWeight: 800, fontSize: 17, letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>CENTAURI KOS</Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.6)', display: { xs: 'none', sm: 'block' } }} noWrap>{panel.title}</Typography>
          </Box>
          <Box sx={{ flex: 1 }} />
          <UserMenu />
        </Toolbar>
      </AppBar>

      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', md: 'block' },
          width,
          flexShrink: 0,
          transition: widthTransition,
          '& .MuiDrawer-paper': { width, overflowX: 'hidden', transition: widthTransition, top: TOPBAR, height: `calc(100% - ${TOPBAR}px)`, display: 'flex', flexDirection: 'column' },
        }}
      >
        <Box sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
          <NavList nav={panel.nav} collapsed={collapsed} />
        </Box>
        <Divider />
        <Tooltip title={collapsed ? 'Perluas' : ''} placement="right">
          <ListItemButton onClick={toggleCollapsed} sx={{ minHeight: 40, px: 2, justifyContent: collapsed ? 'center' : 'flex-start', color: 'text.secondary', flexGrow: 0 }}>
            <ListItemIcon sx={{ minWidth: collapsed ? 0 : 32, color: 'inherit' }}>{collapsed ? <ChevronRightIcon fontSize="small" /> : <ChevronLeftIcon fontSize="small" />}</ListItemIcon>
            {!collapsed && <ListItemText primary="Ciutkan" slotProps={{ primary: { fontSize: 13 } }} />}
          </ListItemButton>
        </Tooltip>
      </Drawer>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} sx={{ display: { md: 'none' } }} slotProps={{ paper: { sx: { width: EXPANDED + 24 } } }}>
        <Toolbar variant="dense" sx={{ minHeight: TOPBAR }}>
          <Typography sx={{ fontWeight: 800, fontSize: 15, letterSpacing: '0.08em' }}>{panel.title}</Typography>
        </Toolbar>
        <Divider />
        <NavList nav={panel.nav} collapsed={false} onNavigate={() => setMobileOpen(false)} />
      </Drawer>

      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', pt: `${TOPBAR}px` }}>
        <Box component="main" sx={{ flex: 1, p: { xs: 2, md: 3 } }}>{children}</Box>
        <PanelFooter title={panel.title} />
      </Box>
    </Box>
  )
}
