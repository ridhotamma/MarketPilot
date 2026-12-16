import { createTheme } from '@mui/material/styles';

/** Warm paper canvas, near-black ink, one blue accent — calm and minimal. */
export const tokens = {
  primary: '#0075de',
  primaryDeep: '#005bab',
  primaryLight: '#eef6fd',
  onPrimary: '#ffffff',
  canvas: '#ffffff',
  surfaceHero: '#fbfaf9',
  surfaceSoft: '#f6f5f4',
  surfaceCard: '#fbfaf9',
  tagFill: '#f2f0ee',
  surfaceFooter: '#1f1e1d',
  footerCard: '#272523',
  footerMuted: '#b4bcc1',
  ink: '#111111',
  inkDeep: '#1f1e1d',
  body: '#31302e',
  muted: '#615d59',
  faint: '#a39e98',
  hairline: '#d9d7d4',
  hairlineSoft: '#e6e6e6',
  ruleHeader: '#d9d7d4',
  ruleFooter: '#68777f',
  shadowLevel1: 'rgba(0,0,0,0.04) 0 1px 2px, rgba(0,0,0,0.03) 0 4px 12px',
  shadowLevel2: 'rgba(0,0,0,0.08) 0 8px 28px',
  error: '#b42318',
  success: '#1a7f37',
  warning: '#a85a00',
} as const;

export const displayFont = "'Inter Variable', Inter, system-ui, -apple-system, sans-serif";
export const bodyFont = displayFont;

export const printHideSx = { '@media print': { display: 'none !important' } } as const;

/** Build the Material UI theme. All styling lives here or in component `sx`. */
export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: tokens.primary,
      dark: tokens.primaryDeep,
      light: tokens.primaryLight,
      contrastText: tokens.onPrimary,
    },
    secondary: { main: tokens.ink, dark: '#000000', light: '#333333', contrastText: tokens.onPrimary },
    background: { default: tokens.surfaceSoft, paper: tokens.canvas },
    text: { primary: tokens.ink, secondary: tokens.muted, disabled: tokens.faint },
    divider: tokens.hairlineSoft,
    success: { main: tokens.success, light: '#edf7f0', dark: '#14612a' },
    info: { main: tokens.primary, light: tokens.primaryLight, dark: tokens.primaryDeep },
    warning: { main: tokens.warning, light: '#fdf5e9', dark: '#7a4400' },
    error: { main: tokens.error, light: '#fdecea', dark: '#8f1c13' },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: bodyFont,
    fontSize: 14,
    h1: { fontFamily: displayFont, fontWeight: 650, fontSize: '2rem', lineHeight: 1.2, letterSpacing: '-0.03em' },
    h2: { fontFamily: displayFont, fontWeight: 650, fontSize: '1.6rem', lineHeight: 1.25, letterSpacing: '-0.02em' },
    h3: { fontFamily: displayFont, fontWeight: 650, fontSize: '1.35rem', lineHeight: 1.3, letterSpacing: '-0.015em' },
    h4: { fontFamily: displayFont, fontWeight: 650, fontSize: '1.25rem', lineHeight: 1.3, letterSpacing: '-0.015em' },
    h5: { fontFamily: displayFont, fontWeight: 600, fontSize: '1.05rem', lineHeight: 1.35, letterSpacing: '-0.01em' },
    h6: { fontFamily: displayFont, fontWeight: 600, fontSize: '0.95rem', lineHeight: 1.4 },
    subtitle1: { fontFamily: displayFont, fontWeight: 600, fontSize: '0.95rem', lineHeight: 1.4 },
    subtitle2: { fontFamily: displayFont, fontWeight: 600, fontSize: '0.85rem', lineHeight: 1.4 },
    body1: { fontFamily: bodyFont, fontWeight: 400, fontSize: '0.9rem', lineHeight: 1.55 },
    body2: { fontFamily: bodyFont, fontWeight: 400, fontSize: '0.84rem', lineHeight: 1.55 },
    button: { fontFamily: displayFont, fontWeight: 500, fontSize: '0.84rem', lineHeight: 1.25, textTransform: 'none' },
    caption: { fontFamily: bodyFont, fontWeight: 400, fontSize: '0.76rem', lineHeight: 1.45 },
    overline: {
      fontFamily: displayFont,
      fontWeight: 600,
      fontSize: '0.72rem',
      lineHeight: 1.3,
      letterSpacing: 0,
      textTransform: 'none',
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: { scrollBehavior: 'smooth' },
        body: {
          backgroundColor: tokens.surfaceSoft,
          color: tokens.ink,
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
          fontFeatureSettings: '"lnum", "locl"',
        },
        '::selection': { backgroundColor: tokens.primary, color: tokens.onPrimary },
        '@media print': { body: { backgroundColor: '#fff' } },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true, size: 'small' },
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '5px 12px',
          minHeight: 32,
          boxShadow: 'none',
          '&:active': { transform: 'scale(0.985)' },
        },
        contained: {
          borderRadius: 999,
          padding: '6px 16px',
          '&.MuiButton-containedPrimary': {
            backgroundColor: tokens.primary,
            '&:hover': { backgroundColor: tokens.primaryDeep },
          },
        },
        outlined: {
          backgroundColor: tokens.canvas,
          borderColor: tokens.hairlineSoft,
          color: tokens.ink,
          '&:hover': { backgroundColor: tokens.surfaceCard, borderColor: tokens.hairline },
        },
        text: { '&:hover': { backgroundColor: 'rgba(0,0,0,0.04)' } },
      },
    },
    MuiButtonBase: { defaultProps: { disableRipple: true } },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          borderColor: tokens.hairlineSoft,
          color: tokens.muted,
          textTransform: 'none',
          fontFamily: displayFont,
          fontWeight: 500,
          fontSize: '0.8rem',
          padding: '6px 12px',
          backgroundColor: tokens.canvas,
          '&:hover': { backgroundColor: tokens.surfaceCard },
          '&.Mui-selected': {
            backgroundColor: tokens.primaryLight,
            color: tokens.primaryDeep,
            borderColor: tokens.primary,
            '&:hover': { backgroundColor: tokens.primaryLight },
          },
        },
      },
    },
    MuiToggleButtonGroup: {
      styleOverrides: {
        grouped: {
          '&:not(:first-of-type)': { borderLeftColor: tokens.hairlineSoft, marginLeft: 0 },
        },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { backgroundImage: 'none', boxShadow: 'none' } },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundColor: tokens.canvas,
          border: `1px solid ${tokens.hairlineSoft}`,
          borderRadius: 12,
          boxShadow: 'none',
          backgroundImage: 'none',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontFamily: displayFont,
          fontWeight: 500,
          fontSize: '0.72rem',
          height: 24,
          borderRadius: 6,
        },
        sizeSmall: { height: 22, fontSize: '0.68rem' },
      },
    },
    MuiTextField: { defaultProps: { size: 'small' } },
    MuiFormControl: { defaultProps: { size: 'small' } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          backgroundColor: tokens.canvas,
          fontFamily: bodyFont,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: tokens.hairline },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#c9c6c2' },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: tokens.primary, borderWidth: 1 },
          '& input, & textarea, & .MuiSelect-select': { fontWeight: 400, fontSize: '0.875rem' },
          '& .MuiSelect-select': { paddingTop: 10, paddingBottom: 10, paddingLeft: 12, paddingRight: 32 },
        },
        input: { paddingTop: 10, paddingBottom: 10 },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: {
          fontFamily: bodyFont,
          fontSize: '0.86rem',
          color: tokens.muted,
          '&.Mui-focused': { color: tokens.primaryDeep },
        },
      },
    },
    MuiFormHelperText: { styleOverrides: { root: { marginLeft: 2, marginTop: 4, fontSize: '0.72rem' } } },
    MuiMenuItem: { styleOverrides: { root: { fontSize: '0.84rem', minHeight: 34 } } },
    MuiListSubheader: {
      styleOverrides: {
        root: { fontFamily: displayFont, fontWeight: 600, fontSize: '0.72rem', lineHeight: '28px', color: tokens.muted },
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: { minHeight: 40 },
        indicator: { height: 2, borderRadius: 2, backgroundColor: tokens.primary },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontFamily: displayFont,
          fontWeight: 500,
          fontSize: '0.84rem',
          minHeight: 40,
          minWidth: 0,
          padding: '8px 12px',
          color: tokens.muted,
          '&.Mui-selected': { color: tokens.ink, fontWeight: 600 },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: tokens.hairlineSoft, padding: '10px 12px', fontSize: '0.82rem', fontFamily: bodyFont },
        head: {
          fontFamily: displayFont,
          fontWeight: 600,
          fontSize: '0.74rem',
          color: tokens.muted,
          backgroundColor: tokens.surfaceCard,
          whiteSpace: 'nowrap',
        },
      },
    },
    MuiTooltip: {
      defaultProps: { arrow: true },
      styleOverrides: {
        tooltip: { backgroundColor: tokens.inkDeep, fontSize: '0.74rem', borderRadius: 6, padding: '6px 8px' },
        arrow: { color: tokens.inkDeep },
      },
    },
    MuiAccordion: {
      defaultProps: { disableGutters: true, elevation: 0, square: false },
      styleOverrides: {
        root: {
          border: `1px solid ${tokens.hairlineSoft}`,
          borderRadius: 10,
          backgroundColor: tokens.canvas,
          boxShadow: 'none',
          '&::before': { display: 'none' },
          '&.Mui-expanded': { margin: 0 },
        },
      },
    },
    MuiAccordionSummary: {
      styleOverrides: {
        root: { minHeight: 44, '&.Mui-expanded': { minHeight: 44 } },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: { height: 6, borderRadius: 999, backgroundColor: tokens.tagFill },
        bar: { borderRadius: 999, backgroundColor: tokens.primary },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          fontFamily: bodyFont,
          fontSize: '0.84rem',
          alignItems: 'center',
          padding: '8px 14px',
          border: '1px solid transparent',
        },
        icon: { alignItems: 'center', marginTop: 0, marginRight: 10, padding: 0 },
        message: { padding: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', minWidth: 0 },
        action: { alignItems: 'center', marginTop: 0, marginLeft: 12, padding: 0 },
      },
    },
    MuiDrawer: { styleOverrides: { paper: { backgroundColor: tokens.canvas, backgroundImage: 'none' } } },
    MuiLink: {
      defaultProps: { underline: 'hover' },
      styleOverrides: { root: { color: tokens.primary, fontWeight: 500 } },
    },
    MuiDivider: { styleOverrides: { root: { borderColor: tokens.hairlineSoft } } },
    MuiAvatar: { styleOverrides: { root: { fontFamily: displayFont, fontWeight: 600 } } },
    MuiListItemButton: {
      styleOverrides: {
        root: { borderRadius: 8, minHeight: 36 },
      },
    },
  },
});
