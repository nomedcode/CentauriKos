import { useState } from 'react'
import { Link as RouterLink, NavLink, useNavigate } from 'react-router-dom'
import { AppBar, Avatar, Box, Button, Divider, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Menu, MenuItem, Toolbar, Typography } from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import { Icon } from '@mui/material'
import { useAuth } from '../auth'

const LINKS = {
  guest: [['/search', 'Cari Kos', 'search']],
  seeker: [['/search', 'Cari Kos', 'search'], ['/favorites', 'Favorit', 'favorite_border'], ['/bookings', 'Booking Saya', 'receipt_long']],
  owner: [['/owner', 'Dashboard', 'dashboard'], ['/owner/properties', 'Kos Saya', 'apartment'], ['/owner/bookings', 'Booking Masuk', 'event_note'], ['/owner/balance', 'Saldo', 'account_balance_wallet']],
  admin: [['/admin', 'Dashboard', 'dashboard'], ['/admin/users', 'Pengguna', 'group'], ['/admin/properties', 'Kos', 'apartment'], ['/admin/transactions', 'Transaksi', 'receipt_long'], ['/admin/withdrawals', 'Penarikan', 'payments'], ['/admin/facilities', 'Fasilitas', 'category'], ['/admin/settings', 'Pengaturan', 'settings']],
}

const ROLE_LABEL = { seeker: 'Pencari Kos', owner: 'Pemilik Kos', admin: 'Admin' }

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [anchor, setAnchor] = useState(null)
  const [drawer, setDrawer] = useState(false)
  const links = LINKS[user?.role || 'guest']

  const doLogout = async () => {
    setAnchor(null)
    setDrawer(false)
    await logout()
    navigate('/')
  }

  return (
    <>
      <AppBar position="fixed" color="inherit" elevation={0} sx={{ boxShadow: "0 1px 3px rgba(0, 0, 0, 0.06)" }}>
        <Toolbar variant="dense" sx={{ gap: 1 }}>
          <IconButton edge="start" size="small" sx={{ display: { lg: "none" } }} onClick={() => setDrawer(true)}><MenuIcon /></IconButton>
          <Box component={RouterLink} to="/" sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'inherit', textDecoration: 'none', mr: 2 }}>
            <Typography sx={{ fontWeight: 800, fontSize: 17, letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>CENTAURI KOS</Typography>
          </Box>
          <Box sx={{ display: { xs: 'none', lg: 'flex' }, gap: 0.5, flex: 1 }}>
            {links.map(([to, label]) => (
              <Button key={to} size="small" component={NavLink} to={to} end color="inherit" sx={{ py: 0.5,  color: 'text.secondary', '&.active': { color: 'text.primary', bgcolor: 'grey.100' } }}>{label}</Button>
            ))}
          </Box>
          <Box sx={{ flex: { xs: 1, lg: 0 } }} />
          {user ? (
            <>
              <IconButton size="small" onClick={(e) => setAnchor(e.currentTarget)}>
                <Avatar sx={{ width: 30, height: 30, bgcolor: 'primary.main', fontSize: 15 }}>{user.name[0]?.toUpperCase()}</Avatar>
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
              <Button size="small" component={RouterLink} to="/login" color="inherit">Masuk</Button>
              <Button size="small" component={RouterLink} to="/register" variant="contained">Daftar</Button>
            </>
          )}
        </Toolbar>
      </AppBar>
      <Toolbar variant="dense" />
      <Drawer open={drawer} onClose={() => setDrawer(false)}>
        <Box sx={{ width: 260 }}>
          <Toolbar><Typography sx={{ fontWeight: 800, fontSize: 17, letterSpacing: '0.08em' }}>CENTAURI KOS</Typography></Toolbar>
          <Divider />
          <List>
            {links.map(([to, label, icon]) => (
              <ListItemButton key={to} component={NavLink} to={to} end onClick={() => setDrawer(false)} sx={{ '&.active': { bgcolor: 'grey.100' } }}>
                <ListItemIcon><Icon>{icon}</Icon></ListItemIcon>
                <ListItemText primary={label} />
              </ListItemButton>
            ))}
          </List>
        </Box>
      </Drawer>
    </>
  )
}
