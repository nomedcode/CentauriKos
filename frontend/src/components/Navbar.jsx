import { useState } from 'react'
import { Link as RouterLink, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { AppBar, Box, Button, Divider, Drawer, Icon, IconButton, List, ListItemButton, ListItemIcon, ListItemText, ListSubheader, Menu, MenuItem, Toolbar, Typography, useScrollTrigger } from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { useApi } from '../api'
import { useAuth } from '../auth'
import { CONTACT } from '../pages/Legal'
import { UserAvatar } from './Common'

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
    ['/search?maxPrice=1000000&sort=termurah', 'Di bawah Rp1 jt', 'savings'],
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
    // Owners and admins work in their panel (sidebar); on public pages they get a link back to it.
    owner: [SEARCH, city, ['/console/owner', 'Dashboard', 'dashboard'], HELP],
    admin: [SEARCH, city, ['/console/admin', 'Dashboard', 'dashboard'], HELP],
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

/**
 * The site navbar, shared by public pages and the console.
 * In the console, `onMenuClick` drives the hamburger (sidebar toggle) and the bar stays solid above the sidebar.
 */
export default function Navbar({ onMenuClick, menuLabel }) {
  const { user, logout, openAuth } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const scrolled = useScrollTrigger({ disableHysteresis: true, threshold: 40 })
  const inConsole = !!onMenuClick
  const home = pathname === '/' && !inConsole
  const overlay = home && !scrolled
  const { data: cities } = useApi('properties/cities', { limit: 12 })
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
          ...(inConsole && { zIndex: (theme) => theme.zIndex.drawer + 1 }),
          transition: 'background-color .25s, box-shadow .25s',
          ...(overlay ? { bgcolor: 'transparent', boxShadow: 'none' } : { bgcolor: '#111', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.14)' }),
        }}
      >
        <Toolbar variant="dense" sx={{ gap: 1 }}>
          {inConsole
            ? <IconButton edge="start" size="small" color="inherit" onClick={onMenuClick} aria-label={menuLabel}><MenuIcon /></IconButton>
            : <IconButton edge="start" size="small" color="inherit" sx={{ display: { md: 'none' } }} onClick={() => setDrawer(true)} aria-label="Buka menu"><MenuIcon /></IconButton>}
          <Box component={RouterLink} to="/" sx={{ display: 'flex', alignItems: 'center', color: 'inherit', textDecoration: 'none', mr: 2 }}>
            <Typography sx={{ fontWeight: 800, fontSize: 17, letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>CENTAURI KOS</Typography>
          </Box>
          <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 2.5, flex: 1 }}>
            {nav.map((n) => Array.isArray(n)
              ? <Button key={n[0]} size="small" component={NavLink} to={n[0]} color="inherit" disableRipple sx={navSx}>{n[1]}</Button>
              : <NavMenu key={n.label} label={n.label} items={n.items} active={n.items.some((it) => typeof it[0] === 'string' && (pathname === it[0] || pathname.startsWith(it[0] + '/')))} />)}
          </Box>
          <Box sx={{ flex: { xs: 1, md: 0 } }} />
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
                <MenuItem onClick={() => { setAnchor(null); navigate(user.role === 'seeker' ? '/profile' : '/console/profile') }}>Profil</MenuItem>
                <MenuItem onClick={doLogout}>Keluar</MenuItem>
              </Menu>
            </>
          ) : (
            <>
              <Button size="small" onClick={() => openAuth('login')} color="inherit">Masuk</Button>
              <Button size="small" onClick={() => openAuth('register')} variant="contained" sx={{ bgcolor: '#fff', color: 'text.primary', '&:hover': { bgcolor: 'grey.200' } }}>Daftar</Button>
            </>
          )}
        </Toolbar>
      </AppBar>
      {!home && <Toolbar variant="dense" />}
      <Drawer open={drawer} onClose={closeDrawer}>
        <Box sx={{ width: 280 }}>
          <Toolbar variant="dense"><Typography sx={{ fontWeight: 800, fontSize: 17, letterSpacing: '0.08em' }}>CENTAURI KOS</Typography></Toolbar>
          <Divider />
          <List dense>
            {nav.map((n) => Array.isArray(n) ? (
              <ListItemButton key={n[0]} component={NavLink} to={n[0]} end onClick={closeDrawer} sx={{ '&.active': { bgcolor: 'grey.100' } }}>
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
        </Box>
      </Drawer>
    </>
  )
}
