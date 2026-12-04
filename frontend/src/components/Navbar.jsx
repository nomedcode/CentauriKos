import { useState } from 'react'
import { flushSync } from 'react-dom'
import { Link as RouterLink, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { AppBar, Box, Button, Divider, Drawer, Icon, IconButton, List, ListItemButton, ListItemIcon, ListItemText, ListSubheader, Menu, MenuItem, Switch, Toolbar, Tooltip, Typography, useScrollTrigger } from '@mui/material'
import { useColorScheme } from '@mui/material/styles'
import MenuIcon from '@mui/icons-material/Menu'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { useApi } from '../api'
import { useAuth } from '../auth'
import { CONTACT } from '../pages/Legal'
import { UserAvatar } from './Common'
import Logo from './Logo'
import { LITE } from '../perf'

const SEARCH = {
  label: 'Cari Kos',
  items: [
    ['/search', 'Semua kos', 'apps'],
    '-',
    ['/search?type=putra', 'Kos putra', 'man'],
    ['/search?type=putri', 'Kos putri', 'woman'],
    ['/search?type=campur', 'Kos campur', 'groups'],
    '-',
    ['/search?available=1', 'Masih ada kamar', 'event_available'],
    ['/search?max_price=1000000&sort=termurah', 'Di bawah Rp1 jt', 'savings'],
    ['/search?sort=rating', 'Rating tertinggi', 'star_outline'],
  ],
}

const HELP = {
  label: 'Bantuan',
  items: [
    ['/terms', 'Syarat & Ketentuan', 'description'],
    ['/privacy', 'Kebijakan Privasi', 'privacy_tip'],
    [`mailto:${CONTACT}`, 'Hubungi kami', 'mail_outline'],
  ],
}

function navFor(role, cities, openAuth) {
  const city = { label: 'Kota', items: (cities || []).map((c) => [`/search?city=${encodeURIComponent(c.city)}`, c.city, 'location_city']) }
  return {
    guest: [
      SEARCH,
      city,
      { label: 'Pemilik Kos', items: [[() => openAuth('register', { role: 'owner' }), 'Daftarkan kos gratis', 'add_home_work'], [() => openAuth('login'), 'Masuk sebagai pemilik', 'login']] },
      HELP,
    ],
    seeker: [SEARCH, city, ['/favorites', 'Favorit', 'favorite_border'], ['/bookings', 'Booking Saya', 'receipt_long'], HELP],
    owner: [
      ['/owner', 'Dashboard', 'dashboard'],
      { label: 'Kos Saya', items: [['/owner/properties', 'Semua kos saya', 'apartment'], ['/owner/properties/new', 'Tambah kos baru', 'add_home']] },
      ['/owner/bookings', 'Booking Masuk', 'event_note'],
      ['/owner/balance', 'Saldo', 'account_balance_wallet'],
      HELP,
    ],
    admin: [
      ['/admin', 'Dashboard', 'dashboard'],
      { label: 'Kelola', items: [['/admin/users', 'Pengguna', 'group'], ['/admin/properties', 'Kos', 'apartment'], ['/admin/facilities', 'Fasilitas', 'category']] },
      { label: 'Keuangan', items: [['/admin/transactions', 'Transaksi', 'receipt_long'], ['/admin/withdrawals', 'Penarikan', 'payments']] },
      ['/admin/settings', 'Pengaturan', 'settings'],
    ],
  }[role]
}

const ROLE_LABEL = { seeker: 'Pencari Kos', owner: 'Pemilik Kos', admin: 'Admin' }
const linkProps = (to) => (typeof to !== 'string' ? {} : to.startsWith('mailto:') ? { component: 'a', href: to } : { component: RouterLink, to })
const run = (to) => typeof to === 'function' && to()
const navSx = {
  color: 'rgba(255, 255, 255, 0.75)',
  '&:hover, &.Mui-focusVisible, &.active, &[aria-current]': { color: '#fff', bgcolor: 'transparent', textDecoration: 'underline', textDecorationThickness: '2px', textUnderlineOffset: '6px' },
}

function NavMenu({ label, items, active }) {
  const [anchor, setAnchor] = useState(null)
  const close = () => setAnchor(null)
  return (
    <>
      <Button
        size="small"
        color="inherit"
        disableRipple
        aria-current={active ? 'page' : undefined}
        onClick={(e) => setAnchor(e.currentTarget)}
        endIcon={<ExpandMoreIcon sx={{ transition: 'transform .2s', transform: anchor ? 'rotate(180deg)' : 'none' }} />}
        sx={{ ...navSx, '& .MuiButton-endIcon': { ml: 0.25 } }}
      >
        {label}
      </Button>
      <Menu anchorEl={anchor} open={!!anchor} onClose={close} slotProps={{ paper: { sx: { minWidth: 220, mt: 0.5 } } }}>
        {items.length === 0 && <MenuItem disabled dense>Memuat...</MenuItem>}
        {items.map((item, i) => item === '-' ? <Divider key={i} /> : (
          <MenuItem key={i} dense {...linkProps(item[0])} onClick={() => { close(); run(item[0]) }}>
            <ListItemIcon><Icon fontSize="small">{item[2]}</Icon></ListItemIcon>
            <ListItemText primary={item[1]} />
            {item[3] && <Typography variant="body2" color="text.secondary" sx={{ ml: 3 }}>{item[3]}</Typography>}
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}

const swapIcon = (shown) => ({
  position: 'absolute', fontSize: 20, transition: 'transform .5s cubic-bezier(.34,1.56,.64,1), opacity .25s',
  transform: shown ? 'none' : 'rotate(-120deg) scale(0)', opacity: shown ? 1 : 0,
})

function useThemeSwitch() {
  const { mode, systemMode, setMode } = useColorScheme()
  const dark = (mode === 'system' ? systemMode : mode) === 'dark'

  // A gentle whole-page cross-fade (two browser snapshots, no per-element transitions) where View Transitions
  // are supported; elsewhere, and on lite devices, the switch is instant.
  const toggle = () => {
    const next = dark ? 'light' : 'dark'
    if (!document.startViewTransition || LITE) return setMode(next)
    document.startViewTransition(() => flushSync(() => setMode(next)))
  }
  return { ready: !!mode, dark, toggle }
}

function ThemeToggle() {
  const { ready, dark, toggle } = useThemeSwitch()
  if (!ready) return null
  return (
    <Tooltip title={dark ? 'Mode terang' : 'Mode gelap'}>
      <IconButton size="small" color="inherit" onClick={toggle} aria-label={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'} sx={{
        width: 34, height: 34, transition: 'background-color .2s, transform .15s',
        '&:hover': { bgcolor: 'rgba(255,255,255,0.12)', '& .sun': { color: 'secondary.main' } }, '&:active': { transform: 'scale(0.9)' },
      }}>
        <Icon className="sun" sx={{ ...swapIcon(dark), transition: `${swapIcon(dark).transition}, color .2s` }}>light_mode</Icon>
        <Icon sx={swapIcon(!dark)}>dark_mode</Icon>
      </IconButton>
    </Tooltip>
  )
}

// Phones keep the toolbar for Masuk/Daftar, so the switch lives in the drawer there.
function DrawerThemeItem() {
  const { ready, dark, toggle } = useThemeSwitch()
  if (!ready) return null
  return (
    <List dense>
      <ListItemButton onClick={toggle}>
        <ListItemIcon sx={{ minWidth: 40 }}><Icon sx={{ color: dark ? 'secondary.main' : 'inherit' }}>{dark ? 'light_mode' : 'dark_mode'}</Icon></ListItemIcon>
        <ListItemText primary="Mode gelap" />
        <Switch edge="end" size="small" checked={dark} tabIndex={-1} sx={{ pointerEvents: 'none' }} />
      </ListItemButton>
    </List>
  )
}

export default function Navbar() {
  const { user, logout, openAuth } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const scrolled = useScrollTrigger({ disableHysteresis: true, threshold: 40 })
  const home = pathname === '/'
  const overlay = home && !scrolled
  const { data: cities } = useApi('properties/cities.php')
  const [anchor, setAnchor] = useState(null)
  const [drawer, setDrawer] = useState(false)
  const nav = navFor(user?.role || 'guest', cities, openAuth)
  const closeDrawer = () => setDrawer(false)

  const doLogout = async () => {
    setAnchor(null)
    setDrawer(false)
    navigate('/')
    await logout()
  }

  return (
    <>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          color: '#fff',
          transition: 'background-color .25s, box-shadow .25s',
          ...(overlay ? { bgcolor: 'transparent', boxShadow: 'none' } : { bgcolor: 'rgba(15, 22, 41, 0.86)', backdropFilter: 'saturate(160%) blur(14px)', boxShadow: '0 1px 0 rgba(255,255,255,0.06), 0 8px 24px rgba(15,22,41,0.18)' }),
        }}
      >
        <Toolbar variant="dense" sx={{ gap: 1 }}>
          <IconButton edge="start" size="small" sx={{ display: { md: 'none' } }} onClick={() => setDrawer(true)}><MenuIcon /></IconButton>
          <Box component={RouterLink} to="/" sx={{ display: 'flex', alignItems: 'center', color: 'inherit', textDecoration: 'none', mr: 2 }}>
            <Logo />
          </Box>
          <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 2.5, flex: 1 }}>
            {nav.map((n) => Array.isArray(n)
              ? <Button key={n[0]} size="small" component={NavLink} to={n[0]} end={n[0] === '/owner' || n[0] === '/admin'} color="inherit" disableRipple sx={navSx}>{n[1]}</Button>
              : <NavMenu key={n.label} label={n.label} items={n.items} active={n.items.some((it) => typeof it[0] === 'string' && (pathname === it[0] || pathname.startsWith(it[0] + '/')))} />)}
          </Box>
          <Box sx={{ flex: { xs: 1, md: 0 } }} />
          <Box sx={{ display: { xs: 'none', sm: 'flex' } }}><ThemeToggle /></Box>
          {user ? (
            <>
              <IconButton size="small" onClick={(e) => setAnchor(e.currentTarget)}>
                <UserAvatar name={user.name} src={user.avatar} size={30} sx={{ bgcolor: '#fff', color: '#111' }} />
              </IconButton>
              <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
                <Box sx={{ px: 2, py: 1 }}>
                  <Typography sx={{ fontWeight: 500 }}>{user.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{ROLE_LABEL[user.role]}</Typography>
                </Box>
                <Divider />
                <MenuItem onClick={() => { setAnchor(null); navigate('/profile') }}>Profil</MenuItem>
                <MenuItem onClick={doLogout}>Keluar</MenuItem>
              </Menu>
            </>
          ) : (
            <>
              <Button size="small" onClick={() => openAuth('login')} color="inherit" sx={{
                borderRadius: 999, px: 1.75, fontWeight: 600, transition: 'background-color .2s, transform .15s',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.12)' }, '&:active': { transform: 'scale(0.94)' },
              }}>Masuk</Button>
              <Button size="small" onClick={() => openAuth('register')} variant="contained" color="secondary" sx={{
                position: 'relative', overflow: 'hidden', borderRadius: 999, px: 2, fontWeight: 700, transition: 'transform .15s, box-shadow .2s',
                '&:hover': { transform: 'translateY(-1px)', boxShadow: '0 6px 18px rgba(212,162,76,0.45)' }, '&:active': { transform: 'scale(0.94)' },
                '&::after': { content: '""', position: 'absolute', inset: 0, width: '45%', background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent)', animation: LITE ? 'none' : 'shine 3.5s ease-in-out 1.5s infinite' },
              }}>Daftar</Button>
            </>
          )}
        </Toolbar>
      </AppBar>
      {!home && <Toolbar variant="dense" />}
      <Drawer open={drawer} onClose={closeDrawer}>
        <Box sx={{ width: 280 }}>
          <Toolbar variant="dense"><Logo size={24} /></Toolbar>
          <Divider />
          <List dense>
            {nav.map((n) => Array.isArray(n) ? (
              <ListItemButton key={n[0]} component={NavLink} to={n[0]} end onClick={closeDrawer} sx={{ '&.active': { bgcolor: 'action.selected' } }}>
                <ListItemIcon sx={{ minWidth: 40 }}><Icon>{n[2]}</Icon></ListItemIcon>
                <ListItemText primary={n[1]} />
              </ListItemButton>
            ) : (
              <Box key={n.label}>
                <ListSubheader sx={{ lineHeight: '36px' }}>{n.label}</ListSubheader>
                {n.items.filter((it) => it !== '-').map((it) => (
                  <ListItemButton key={it[1]} {...linkProps(it[0])} selected={it[0] === pathname} onClick={() => { closeDrawer(); run(it[0]) }}>
                    <ListItemIcon sx={{ minWidth: 40 }}><Icon>{it[2]}</Icon></ListItemIcon>
                    <ListItemText primary={it[1]} />
                    {it[3] && <Typography variant="body2" color="text.secondary">{it[3]}</Typography>}
                  </ListItemButton>
                ))}
              </Box>
            ))}
          </List>
          <Divider />
          <DrawerThemeItem />
        </Box>
      </Drawer>
    </>
  )
}
