import { AppBar, Box, Container, CssBaseline, Stack, ThemeProvider, Toolbar, Typography } from '@mui/material';
import { theme } from '~/web/app/theme';

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <AppBar position="static" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Toolbar>
            <Typography variant="h6" component="h1" sx={{ fontWeight: 600 }}>
              MarketPilot
            </Typography>
          </Toolbar>
        </AppBar>

        <Container
          component="main"
          maxWidth="md"
          sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', py: 6 }}
        >
          <Stack spacing={1.5} sx={{ textAlign: 'center' }}>
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              UI boilerplate
            </Typography>
            <Typography color="text.secondary">The frontend has been reset. Start building here.</Typography>
            <Typography variant="caption" color="text.secondary">
              React · TypeScript · Material UI · TanStack Query · Zustand · nuqs
            </Typography>
          </Stack>
        </Container>
      </Box>
    </ThemeProvider>
  );
}
