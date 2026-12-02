import { Box, IconButton, InputAdornment, Paper, Stack, TextField, Typography } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import RemoveIcon from '@mui/icons-material/Remove'

export const digits = (v) => String(v ?? '').replace(/\D/g, '')
const thousands = (v) => digits(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

export function FormSection({ title, description, children }) {
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 3 } }}>
      <Typography variant="h6" sx={{ fontWeight: 600 }}>{title}</Typography>
      {description && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{description}</Typography>}
      <Stack spacing={2.5} sx={{ mt: 2.5 }}>{children}</Stack>
    </Paper>
  )
}

export function MoneyField({ value, onChange, suffix, ...props }) {
  return (
    <TextField
      {...props}
      value={thousands(value)}
      onChange={(e) => onChange(digits(e.target.value))}
      slotProps={{
        input: {
          startAdornment: <InputAdornment position="start">Rp</InputAdornment>,
          endAdornment: suffix && <InputAdornment position="end">{suffix}</InputAdornment>,
        },
        htmlInput: { inputMode: 'numeric' },
      }}
    />
  )
}

export function CountField({ label, value, onChange, min = 1, max = 1000, helperText }) {
  const n = Number(value) || min
  const set = (v) => onChange(Math.min(max, Math.max(min, v)))
  const square = { border: 1, borderColor: 'divider', borderRadius: 1 }
  return (
    <Box>
      <Typography variant="body2" sx={{ fontWeight: 500, mb: 1 }}>{label}</Typography>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <IconButton onClick={() => set(n - 1)} disabled={n <= min} sx={square} aria-label="Kurangi"><RemoveIcon fontSize="small" /></IconButton>
        <TextField value={n} onChange={(e) => set(Number(digits(e.target.value)) || min)} fullWidth={false} sx={{ width: 80 }} slotProps={{ htmlInput: { inputMode: 'numeric', style: { textAlign: 'center' } } }} />
        <IconButton onClick={() => set(n + 1)} disabled={n >= max} sx={square} aria-label="Tambah"><AddIcon fontSize="small" /></IconButton>
      </Stack>
      {helperText && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>{helperText}</Typography>}
    </Box>
  )
}
