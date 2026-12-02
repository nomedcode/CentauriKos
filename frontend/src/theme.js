import { createTheme } from '@mui/material/styles'

const BUTTON_SIZES = { small: [2, 8, '0.875rem'], medium: [4, 12, '0.9375rem'], large: [6, 16, '1rem'] }

export default createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#3c3c3c', contrastText: '#ffffff' },
    secondary: { main: '#6b6b6b' },
    background: { default: '#f5f5f5', paper: '#ffffff' },
    text: { primary: '#1f1f1f', secondary: '#5f5f5f' },
    divider: '#e0e0e0',
  },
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
          variants: Object.entries(BUTTON_SIZES).flatMap(([size, [y, x, fontSize]]) => [
            { props: { size }, style: { fontSize, padding: `${y}px ${x}px` } },
            { props: { size, variant: 'outlined' }, style: { padding: `${y - 1}px ${x - 1}px` } },
            { props: { size, variant: 'text' }, style: { padding: `${y}px ${x / 2}px` } },
          ]),
        },
      },
    },
    MuiCard: { defaultProps: { variant: 'outlined' } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiTextField: { defaultProps: { size: 'small', fullWidth: true } },
    MuiChip: { styleOverrides: { root: { borderRadius: 4 } } },
  },
})
