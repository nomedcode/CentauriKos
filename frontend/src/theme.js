import { createTheme } from '@mui/material/styles'

const BUTTON_SIZES = { small: [2, 8, '0.875rem'], medium: [4, 12, '0.9375rem'], large: [6, 16, '1rem'] }

const SECONDARY = { main: '#d4a24c', dark: '#b8862f', contrastText: '#1c2541' }

// Faint wash of the primary colour that works in both schemes, e.g. tint(0.06).
export const tint = (alpha) => `rgba(var(--mui-palette-primary-mainChannel) / ${alpha})`
// Brand navy for text that always sits on gold or white, whatever the scheme.
export const NAVY = '#1c2541'

export default createTheme({
  // The scheme is a class on <html> (set before paint by the script in index.html), so switching only swaps CSS variables.
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: NAVY, dark: '#0f1629', contrastText: '#ffffff' },
        secondary: SECONDARY,
        background: { default: '#f6f5f2', paper: '#ffffff' },
        text: { primary: '#1a1d26', secondary: '#5d6272' },
        divider: '#e7e5e0',
        glass: { main: 'rgba(255, 255, 255, 0.92)' },
        night: { main: '#0f1629' },
      },
    },
    dark: {
      palette: {
        primary: { main: '#9cadf0', contrastText: '#0f1629' },
        secondary: SECONDARY,
        background: { default: '#0b1020', paper: '#141a2b' },
        text: { primary: '#e9ebf2', secondary: '#a2a8ba' },
        divider: 'rgba(255, 255, 255, 0.09)',
        grey: { 50: '#121828', 100: '#1a2133', 200: '#202839', 300: '#2a3347', 400: '#4a536a', 500: '#6c7489', 600: '#8e95a8', 700: '#b0b6c5', 800: '#d0d4de', 900: '#eceef3' },
        glass: { main: 'rgba(20, 26, 43, 0.84)' },
        night: { main: '#070b16' },
      },
    },
  },
  // Base unit for numeric `borderRadius` in sx (e.g. 4 → 16px, 5 → 20px).
  shape: { borderRadius: 4 },
  spacing: 6,
  typography: {
    fontFamily: '"Figtree", Roboto, Arial, sans-serif',
    button: { textTransform: 'none', fontWeight: 500 },
    h4: { fontWeight: 500 },
    h5: { fontWeight: 500 },
    h6: { fontWeight: 500 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 10,
          variants: Object.entries(BUTTON_SIZES).flatMap(([size, [y, x, fontSize]]) => [
            { props: { size }, style: { fontSize, padding: `${y}px ${x}px` } },
            { props: { size, variant: 'outlined' }, style: { padding: `${y - 1}px ${x - 1}px` } },
            { props: { size, variant: 'text' }, style: { padding: `${y}px ${x / 2}px` } },
          ]),
        },
      },
    },
    MuiCard: { defaultProps: { variant: 'outlined' }, styleOverrides: { root: { borderRadius: 16 } } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiTextField: { defaultProps: { size: 'small', fullWidth: true } },
    MuiChip: { styleOverrides: { root: { borderRadius: 999 } } },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 10 } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 12 } } },
    MuiMenu: { styleOverrides: { paper: { borderRadius: 12, marginTop: 4, boxShadow: '0 12px 32px rgba(28,37,65,0.14)' } } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 20 } } },
    MuiCssBaseline: {
      styleOverrides: {
        '@keyframes fadeUp': { from: { opacity: 0, transform: 'translateY(18px)' }, to: { opacity: 1, transform: 'none' } },
        '@keyframes drawLine': { to: { strokeDashoffset: 0 } },
        '@keyframes starIn': { from: { opacity: 0, transform: 'scale(0)' }, to: { opacity: 1, transform: 'scale(1)' } },
        '@keyframes twinkle': { '0%,100%': { opacity: 0.35 }, '50%': { opacity: 1 } },
        '@keyframes heroZoom': { from: { transform: 'scale(1.15)' }, to: { transform: 'scale(1.03)' } },
        '@keyframes drift': { '0%,100%': { transform: 'translate(0,0) scale(1)' }, '33%': { transform: 'translate(6%,-8%) scale(1.1)' }, '66%': { transform: 'translate(-5%,6%) scale(0.95)' } },
        '@keyframes shoot': { '0%': { transform: 'translate(0,0) rotate(-35deg)', opacity: 0 }, '3%': { opacity: 1 }, '12%': { transform: 'translate(-420px,300px) rotate(-35deg)', opacity: 0 }, '100%': { transform: 'translate(-420px,300px) rotate(-35deg)', opacity: 0 } },
        '@keyframes dialogIn': { '0%': { opacity: 0, transform: 'translateY(28px) scale(0.94)' }, '60%': { opacity: 1, transform: 'translateY(-4px) scale(1.01)' }, '100%': { opacity: 1, transform: 'none' } },
        '@keyframes slideFromRight': { from: { opacity: 0, transform: 'translateX(32px)' }, to: { opacity: 1, transform: 'none' } },
        '@keyframes slideFromLeft': { from: { opacity: 0, transform: 'translateX(-32px)' }, to: { opacity: 1, transform: 'none' } },
        '@keyframes shake': { '0%,100%': { transform: 'none' }, '20%': { transform: 'translateX(-8px)' }, '40%': { transform: 'translateX(7px)' }, '60%': { transform: 'translateX(-5px)' }, '80%': { transform: 'translateX(3px)' } },
        '@keyframes shine': { from: { transform: 'translateX(-120%) skewX(-20deg)' }, to: { transform: 'translateX(220%) skewX(-20deg)' } },
        '@keyframes glowPulse': { '0%,100%': { opacity: 0.25, transform: 'scale(0.85)' }, '50%': { opacity: 0.9, transform: 'scale(1.1)' } },
        '@keyframes checkDraw': { from: { strokeDashoffset: 30 }, to: { strokeDashoffset: 0 } },
        '@keyframes ringIn': { from: { transform: 'scale(0.4)', opacity: 0 }, to: { transform: 'scale(1)', opacity: 1 } },
        '@keyframes pop': { '0%': { transform: 'scale(1)' }, '40%': { transform: 'scale(1.35)' }, '100%': { transform: 'scale(1)' } },
        // Theme switch (see ThemeToggle): a short whole-page cross-fade, composited by the browser from two snapshots.
        '::view-transition-old(root), ::view-transition-new(root)': { animationDuration: '.32s', animationTimingFunction: 'cubic-bezier(.4,0,.2,1)' },
        // Lite devices (see src/perf.js): backdrop blur is the most expensive effect while scrolling, so drop it.
        'html.lite *, html.lite *::before, html.lite *::after': { backdropFilter: 'none !important', WebkitBackdropFilter: 'none !important' },
        '@media (prefers-reduced-motion: reduce)': { '*, *::before, *::after': { animationDuration: '0.01ms !important', transitionDuration: '0.01ms !important' } },
      },
    },
  },
})
