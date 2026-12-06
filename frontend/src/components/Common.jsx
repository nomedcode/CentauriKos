import { Alert, Avatar, Box, Chip, Icon, Paper, Stack, Typography } from '@mui/material'
import { BOOKING_STATUS, WITHDRAWAL_STATUS } from '../api'

export function ErrorBox({ message }) {
  return message ? <Alert severity="error" sx={{ my: 2 }}>{message}</Alert> : null
}

export function PageTitle({ title, subtitle, action }) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3, justifyContent: 'space-between', alignItems: { sm: 'center' } }}>
      <Box>
        <Typography variant="h5">{title}</Typography>
        {subtitle && <Typography color="text.secondary">{subtitle}</Typography>}
      </Box>
      {action}
    </Stack>
  )
}

export function Empty({ icon = 'inbox', text }) {
  return (
    <Paper variant="outlined" sx={{ p: 6, textAlign: 'center', color: 'text.secondary' }}>
      <Icon sx={{ fontSize: 48, mb: 1 }}>{icon}</Icon>
      <Typography>{text}</Typography>
    </Paper>
  )
}

// `filled` gives the chip a solid background (used in tables, where an outline is hard to scan).
export function BookingStatus({ status, filled = false }) {
  const s = BOOKING_STATUS[status] || { label: status, color: 'default' }
  return <Chip size="small" label={s.label} color={s.color} variant={filled ? 'filled' : 'outlined'} />
}

export function WithdrawalStatus({ status }) {
  const s = WITHDRAWAL_STATUS[status] || { label: status, color: 'default' }
  return <Chip size="small" label={s.label} color={s.color} variant="outlined" />
}

export function StatCard({ icon, label, value }) {
  return (
    <Paper variant="outlined" sx={{ p: 2.5, display: 'flex', gap: 2, alignItems: 'center' }}>
      <Box sx={{ width: 48, height: 48, borderRadius: 1, bgcolor: 'grey.100', display: 'grid', placeItems: 'center' }}>
        <Icon>{icon}</Icon>
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography variant="h6" noWrap>{value}</Typography>
      </Box>
    </Paper>
  )
}

export const gridCols = (xs, sm, md, lg = md) => ({
  display: 'grid',
  gap: 2,
  gridTemplateColumns: { xs: `repeat(${xs}, 1fr)`, sm: `repeat(${sm}, 1fr)`, md: `repeat(${md}, 1fr)`, lg: `repeat(${lg}, 1fr)` },
})

export const kosGrid = {
  display: 'grid',
  gap: 2,
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(280px, 100%), 1fr))',
}

export const UserAvatar = ({ name, src, size = 40, sx }) => (
  <Avatar src={src || undefined} alt={name} sx={{ width: size, height: size, fontSize: size * 0.45, ...sx }}>{name?.[0]?.toUpperCase()}</Avatar>
)
