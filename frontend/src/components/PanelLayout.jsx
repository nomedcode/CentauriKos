import { useState } from 'react'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import { Box, Divider, Drawer, Icon, List, ListItemButton, ListItemIcon, ListItemText, Stack, Toolbar, Tooltip, Typography, useMediaQuery } from '@mui/material'
import { CONTACT } from '../pages/Legal'
import Navbar from './Navbar'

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
    <Stack component="footer" direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ px: { xs: 2, md: 3 }, py: 1.5, bgcolor: '#111', justifyContent: 'space-between', color: 'rgba(255, 255, 255, 0.7)' }}>
      <Typography variant="caption">© {new Date().getFullYear()} Centauri Kos · {title}</Typography>
      <Stack direction="row" spacing={2}>
        {links.map(([to, label]) => {
          const props = to.startsWith('mailto:') ? { component: 'a', href: to } : { component: RouterLink, to }
          return <Typography key={to} variant="caption" {...props} sx={{ color: 'inherit', textDecoration: 'none', '&:hover': { color: '#fff' } }}>{label}</Typography>
        })}
      </Stack>
    </Stack>
  )
}

// Back-office layout for owners and admins: the site navbar, a collapsible sidebar, and a full-width footer.
export default function PanelLayout({ panel, children }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(STORAGE_KEY) === 'collapsed')
  const [mobileOpen, setMobileOpen] = useState(false)
  const isDesktop = useMediaQuery((theme) => theme.breakpoints.up('md'))
  const width = collapsed ? COLLAPSED : EXPANDED

  const toggleCollapsed = () => {
    const next = !collapsed
    setCollapsed(next)
    localStorage.setItem(STORAGE_KEY, next ? 'collapsed' : 'expanded')
  }

  const widthTransition = (theme) => theme.transitions.create('width', { duration: theme.transitions.duration.shorter })

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Desktop: the hamburger collapses/expands the sidebar. Mobile: it opens the menu drawer. */}
      <Navbar
        onMenuClick={isDesktop ? toggleCollapsed : () => setMobileOpen(true)}
        menuLabel={isDesktop ? (collapsed ? 'Perluas menu' : 'Ciutkan menu') : 'Buka menu'}
      />

      <Box sx={{ flex: 1, display: 'flex' }}>
        {/* The sidebar column (and its border) ends where the footer starts; the menu inside sticks below the navbar. */}
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            width,
            flexShrink: 0,
            borderRight: 1,
            borderColor: 'divider',
            bgcolor: 'background.paper',
            transition: widthTransition,
            '& .MuiDrawer-paper': { position: 'sticky', top: TOPBAR, width: '100%', height: 'auto', maxHeight: `calc(100vh - ${TOPBAR}px)`, border: 0, overflowX: 'hidden', overflowY: 'auto' },
          }}
        >
          <NavList nav={panel.nav} collapsed={collapsed} />
        </Drawer>
        <Box component="main" sx={{ flex: 1, minWidth: 0, p: { xs: 2, md: 3 } }}>{children}</Box>
      </Box>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} sx={{ display: { md: 'none' } }} slotProps={{ paper: { sx: { width: EXPANDED + 24 } } }}>
        <Toolbar variant="dense" sx={{ minHeight: TOPBAR }}>
          <Typography sx={{ fontWeight: 800, fontSize: 15, letterSpacing: '0.08em' }}>{panel.title}</Typography>
        </Toolbar>
        <Divider />
        <NavList nav={panel.nav} collapsed={false} onNavigate={() => setMobileOpen(false)} />
      </Drawer>

      <PanelFooter title={panel.title} />
    </Box>
  )
}
