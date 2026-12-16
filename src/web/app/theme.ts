import { createTheme } from '@mui/material/styles';

/** Minimal Material UI theme for the boilerplate. */
export const theme = createTheme({
  typography: {
    fontFamily: "'Inter Variable', Inter, system-ui, -apple-system, sans-serif",
  },
  shape: { borderRadius: 8 },
});
