import { Box } from '@mui/material'

// Mark: a house outline with a four-point star inside (Alpha Centauri).
// Uses currentColor so it adapts to dark and light backgrounds.
export function LogoMark({ size = 26 }) {
  return (
    <Box component="svg" viewBox="0 0 32 32" width={size} height={size} aria-hidden sx={{ display: 'block', flexShrink: 0 }}>
      <path d="M5 14.2 16 5l11 9.2V26a1.5 1.5 0 0 1-1.5 1.5h-19A1.5 1.5 0 0 1 5 26V14.2Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M16 13.2c.5 3.3 1.9 4.7 5.2 5.2-3.3.5-4.7 1.9-5.2 5.2-.5-3.3-1.9-4.7-5.2-5.2 3.3-.5 4.7-1.9 5.2-5.2Z" fill="#d4a24c" />
    </Box>
  )
}

export default function Logo({ size = 26, sx }) {
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: { xs: 0.75, sm: 1.25 }, whiteSpace: 'nowrap', lineHeight: 1, ...sx }}>
      <LogoMark size={size} />
      <Box component="span" sx={{ fontSize: { xs: size * 0.5, sm: size * 0.58 }, letterSpacing: { xs: '0.14em', sm: '0.24em' }, textTransform: 'uppercase' }}>
        <Box component="span" sx={{ fontWeight: 700 }}>Centauri</Box>
        <Box component="span" sx={{ fontWeight: 300, opacity: 0.7, ml: '0.45em' }}>Kos</Box>
      </Box>
    </Box>
  )
}
