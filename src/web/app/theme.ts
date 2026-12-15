import { createTheme } from '@mui/material/styles';

/** Snowflake-inspired design tokens: white canvas, cool grey bands, one sky-blue accent. */
export const tokens = {
  primary: '#249edc',
  primaryDeep: '#11567f',
  onPrimary: '#ffffff',
  canvas: '#ffffff',
  surfaceHero: '#fbfbfb',
  surfaceSoft: '#f6f9fa',
  surfaceCard: '#fafafa',
  tagFill: '#ecf1f5',
  surfaceFooter: '#042130',
  footerCard: '#031d2a',
  footerMuted: '#b4bcc1',
  ink: '#000000',
  inkDeep: '#101314',
  body: '#535862',
  muted: '#666666',
  hairline: '#cccccc',
  hairlineSoft: '#e5e5e5',
  ruleHeader: '#a0bbcc',
  ruleFooter: '#68777f',
  shadowLevel1: 'rgba(152,162,179,0.25) 0 2px 6px, rgba(152,162,179,0.1) 0 10px 20px',
  shadowLevel2: 'rgba(0,0,0,0.12) 0 4px 16px',
} as const;

export const displayFont = "'Figtree Variable', 'Figtree', system-ui, sans-serif";
export const bodyFont = "'Lato', system-ui, -apple-system, sans-serif";

export const printHideSx = { '@media print': { display: 'none !important' } } as const;

/** Build the Material UI theme from the Snowflake-derived design tokens. */
export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: tokens.primary, dark: tokens.primaryDeep, light: '#68bdf0', contrastText: tokens.onPrimary },
    secondary: { main: tokens.ink, dark: '#000000', light: '#333333', contrastText: tokens.onPrimary },
    background: { default: tokens.canvas, paper: tokens.canvas },
    text: { primary: tokens.ink, secondary: tokens.body, disabled: tokens.muted },
    divider: tokens.hairlineSoft,
    success: { main: tokens.primary, light: '#eef7fc', dark: tokens.primaryDeep },
    info: { main: tokens.primaryDeep, light: '#eef7fc', dark: tokens.primaryDeep },
    warning: { main: tokens.primaryDeep, light: '#eef7fc', dark: tokens.primaryDeep },
    error: { main: '#b42318', light: '#fdecea', dark: '#8f1c13' },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: bodyFont,
    h1: {
      fontFamily: displayFont,
      fontWeight: 900,
      fontSize: '4rem',
      lineHeight: 0.86,
      letterSpacing: '-0.03em',
      textTransform: 'uppercase',
    },
    h2: {
      fontFamily: displayFont,
      fontWeight: 900,
      fontSize: '2.75rem',
      lineHeight: 0.92,
      letterSpacing: '-0.02em',
      textTransform: 'uppercase',
    },
    h3: { fontFamily: displayFont, fontWeight: 900, fontSize: '2rem', lineHeight: 0.96, letterSpacing: '-0.015em' },
    h4: { fontFamily: displayFont, fontWeight: 900, fontSize: '1.5rem', lineHeight: 1.08, letterSpacing: '-0.01em' },
    h5: { fontFamily: displayFont, fontWeight: 800, fontSize: '1.25rem', lineHeight: 1.2 },
    h6: { fontFamily: displayFont, fontWeight: 800, fontSize: '1.05rem', lineHeight: 1.3 },
    subtitle1: { fontFamily: displayFont, fontWeight: 800, fontSize: '1rem', lineHeight: 1.3 },
    subtitle2: { fontFamily: displayFont, fontWeight: 800, fontSize: '0.875rem', lineHeight: 1.3 },
    body1: { fontFamily: bodyFont, fontWeight: 400, fontSize: '1rem', lineHeight: 1.5 },
    body2: { fontFamily: bodyFont, fontWeight: 400, fontSize: '0.875rem', lineHeight: 1.5 },
    button: {
      fontFamily: displayFont,
      fontWeight: 800,
      fontSize: '0.875rem',
      lineHeight: 1.25,
      letterSpacing: '0.025em',
      textTransform: 'uppercase',
    },
    caption: { fontFamily: bodyFont, fontWeight: 400, fontSize: '0.75rem', lineHeight: 1.45 },
    overline: {
      fontFamily: displayFont,
      fontWeight: 800,
      fontSize: '0.75rem',
      lineHeight: 1.1,
      letterSpacing: '0.04em',
      textTransform: 'uppercase',
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: { scrollBehavior: 'smooth' },
        body: {
          backgroundColor: tokens.canvas,
          color: tokens.ink,
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        },
        '::selection': { backgroundColor: tokens.primary, color: tokens.onPrimary },
        '@media print': { body: { backgroundColor: '#fff' } },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 999,
          fontFamily: displayFont,
          fontWeight: 800,
          textTransform: 'uppercase',
          letterSpacing: '0.025em',
          minHeight: 44,
          padding: '12px 24px',
          transition: 'background-color 140ms ease, border-color 140ms ease, color 140ms ease',
          '&.MuiButton-containedPrimary': {
            border: `1px solid ${tokens.primary}`,
            '&:hover': { backgroundColor: tokens.primaryDeep, borderColor: tokens.primaryDeep },
          },
          '&.MuiButton-containedSecondary': {
            border: `1px solid ${tokens.ink}`,
            '&:hover': { backgroundColor: '#1f1f1f', borderColor: '#1f1f1f' },
          },
          '&.MuiButton-outlinedPrimary': {
            border: `1px solid ${tokens.primary}`,
            backgroundColor: tokens.canvas,
            '&:hover': { backgroundColor: tokens.surfaceSoft, borderColor: tokens.primaryDeep, color: tokens.primaryDeep },
          },
          '&.MuiButton-outlinedSecondary': {
            border: `1px solid ${tokens.ink}`,
            backgroundColor: tokens.canvas,
            '&:hover': { backgroundColor: tokens.surfaceSoft, borderColor: tokens.primary, color: tokens.primary },
          },
          '&.MuiButton-text:hover': { backgroundColor: tokens.surfaceSoft },
        },
        sizeSmall: { minHeight: 36, padding: '8px 16px', fontSize: '0.75rem' },
        sizeLarge: { minHeight: 54, padding: '16px 32px', fontSize: '1rem' },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          textTransform: 'uppercase',
          fontFamily: displayFont,
          fontWeight: 800,
          fontSize: '0.75rem',
          letterSpacing: '0.02em',
          padding: '8px 14px',
          borderColor: tokens.hairline,
          color: tokens.ink,
          '&.Mui-selected': {
            backgroundColor: tokens.primary,
            color: tokens.onPrimary,
            borderColor: tokens.primary,
            '&:hover': { backgroundColor: tokens.primaryDeep },
          },
          '&:hover': { backgroundColor: tokens.surfaceSoft },
        },
      },
    },
    MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundColor: tokens.canvas,
          border: `1px solid ${tokens.hairlineSoft}`,
          borderRadius: 12,
          boxShadow: 'rgba(152,162,179,0.16) 0 2px 6px, rgba(152,162,179,0.08) 0 10px 20px',
          backgroundImage: 'none',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontFamily: displayFont,
          fontWeight: 800,
          fontSize: '0.7rem',
          letterSpacing: '0.02em',
          textTransform: 'uppercase',
          borderRadius: 4,
        },
        sizeSmall: { height: 24, fontSize: '0.66rem' },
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
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: tokens.primary },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: tokens.primary, borderWidth: 1.5 },
          '& input, & textarea': { fontWeight: 400, fontSize: '0.875rem' },
        },
        input: { paddingTop: 11, paddingBottom: 11 },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: { fontFamily: bodyFont, fontSize: '0.875rem', color: tokens.muted, '&.Mui-focused': { color: tokens.primaryDeep } },
      },
    },
    MuiFormHelperText: { styleOverrides: { root: { marginLeft: 2, fontSize: '0.72rem' } } },
    MuiTabs: { styleOverrides: { indicator: { height: 3, borderRadius: 3, backgroundColor: tokens.primary } } },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'uppercase',
          fontFamily: displayFont,
          fontWeight: 800,
          fontSize: '0.78rem',
          letterSpacing: '0.02em',
          minHeight: 44,
          color: tokens.ink,
          '&.Mui-selected': { color: tokens.primary },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: tokens.hairlineSoft, padding: '10px 10px', fontSize: '0.82rem', fontFamily: bodyFont },
        head: {
          fontFamily: displayFont,
          fontWeight: 800,
          fontSize: '0.68rem',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
          color: tokens.muted,
          backgroundColor: tokens.surfaceSoft,
          whiteSpace: 'nowrap',
        },
      },
    },
    MuiTooltip: {
      defaultProps: { arrow: true },
      styleOverrides: { tooltip: { backgroundColor: tokens.surfaceFooter, fontSize: '0.75rem' } },
    },
    MuiAccordion: {
      defaultProps: { disableGutters: true, elevation: 0, square: false },
      styleOverrides: {
        root: {
          border: `1px solid ${tokens.hairlineSoft}`,
          borderRadius: 12,
          backgroundColor: tokens.canvas,
          boxShadow: 'none',
          '&::before': { display: 'none' },
        },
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
        root: { borderRadius: 8, fontFamily: bodyFont, fontSize: '0.85rem', alignItems: 'flex-start' },
        message: { paddingTop: 1 },
      },
    },
    MuiDrawer: { styleOverrides: { paper: { backgroundColor: tokens.canvas, backgroundImage: 'none' } } },
    MuiLink: { defaultProps: { underline: 'hover' }, styleOverrides: { root: { color: tokens.primary, fontWeight: 700 } } },
    MuiDivider: { styleOverrides: { root: { borderColor: tokens.hairlineSoft } } },
    MuiAvatar: { styleOverrides: { root: { fontFamily: displayFont, fontWeight: 800 } } },
    MuiToggleButtonGroup: { styleOverrides: { grouped: { '&:not(:first-of-type)': { borderLeftColor: tokens.hairline } } } },
  },
});
