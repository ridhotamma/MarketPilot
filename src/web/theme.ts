import { createTheme } from '@mui/material/styles';

const sans = "'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";
const display = "'Fraunces Variable', 'Fraunces', Georgia, serif";

/** PasarPilot MUI theme: warm paper, forest green, chili orange, editorial serif display. */
export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#15503B', light: '#2F7A5D', dark: '#0C2B21', contrastText: '#FFFDF7' },
    secondary: { main: '#E25C27', light: '#F08A4B', dark: '#C94D1C', contrastText: '#FFFFFF' },
    background: { default: '#F5F0E4', paper: '#FFFCF6' },
    text: { primary: '#17251E', secondary: '#5F6C64' },
    divider: '#E4DBC8',
    success: { main: '#1E7A4C', light: '#E1F1E7' },
    warning: { main: '#C98A20', light: '#FBF0D7' },
    error: { main: '#B23A2B', light: '#F9E4DF' },
    info: { main: '#2E5E8C', light: '#E5EEF7' },
  },
  shape: { borderRadius: 16 },
  typography: {
    fontFamily: sans,
    h1: { fontFamily: display, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.05 },
    h2: { fontFamily: display, fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.12 },
    h3: { fontFamily: display, fontWeight: 600, letterSpacing: '-0.015em', lineHeight: 1.2 },
    h4: { fontFamily: display, fontWeight: 600, letterSpacing: '-0.01em', lineHeight: 1.25 },
    h5: { fontFamily: display, fontWeight: 600, lineHeight: 1.3 },
    h6: { fontWeight: 750, letterSpacing: '-0.005em', lineHeight: 1.35 },
    subtitle1: { fontWeight: 650 },
    subtitle2: { fontWeight: 700, fontSize: '0.8rem' },
    body1: { fontSize: '0.95rem', lineHeight: 1.62 },
    body2: { fontSize: '0.85rem', lineHeight: 1.6 },
    caption: { fontSize: '0.75rem', lineHeight: 1.45 },
    button: { textTransform: 'none', fontWeight: 700 },
    overline: { fontWeight: 800, letterSpacing: '0.12em', fontSize: '0.7rem' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 999, paddingInline: 18, paddingBlock: 8 },
        sizeLarge: { paddingInline: 24, paddingBlock: 12, fontSize: '0.95rem' },
        sizeSmall: { paddingInline: 13, paddingBlock: 5, fontSize: '0.8rem' },
      },
    },
    MuiToggleButton: {
      styleOverrides: { root: { borderRadius: 999, textTransform: 'none', fontWeight: 650, paddingInline: 13, paddingBlock: 6 } },
    },
    MuiPaper: { defaultProps: { elevation: 0 } },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(255,252,246,0.88)',
          border: '1px solid #E4DBC8',
          backgroundImage: 'none',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 650, borderRadius: 999 },
        sizeSmall: { height: 24, fontSize: '0.72rem' },
      },
    },
    MuiTextField: { defaultProps: { size: 'small' } },
    MuiFormControl: { defaultProps: { size: 'small' } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          backgroundColor: '#FFFDF8',
          '& input, & textarea': { fontWeight: 550 },
        },
        input: { paddingTop: 10, paddingBottom: 10 },
      },
    },
    MuiTabs: { styleOverrides: { indicator: { height: 3, borderRadius: 3 } } },
    MuiTab: {
      styleOverrides: { root: { textTransform: 'none', fontWeight: 700, minHeight: 44, fontSize: '0.85rem' } },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: '#E4DBC8', paddingTop: 8, paddingBottom: 8, paddingLeft: 10, paddingRight: 10, fontSize: '0.82rem' },
        head: {
          fontWeight: 800,
          fontSize: '0.68rem',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          color: '#5F6C64',
          backgroundColor: '#F4EDDD',
          whiteSpace: 'nowrap',
        },
      },
    },
    MuiTooltip: { defaultProps: { arrow: true } },
    MuiAccordion: {
      defaultProps: { disableGutters: true, elevation: 0, square: false },
      styleOverrides: {
        root: {
          border: '1px solid #E4DBC8',
          borderRadius: 16,
          backgroundColor: 'rgba(255,252,246,0.88)',
          '&::before': { display: 'none' },
        },
      },
    },
  },
});
