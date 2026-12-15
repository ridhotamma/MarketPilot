import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
  CssBaseline,
  Snackbar,
  Stack,
  ThemeProvider,
  Typography,
} from '@mui/material';
import { useEffect } from 'react';
import { theme } from '~/web/app/theme';
import { AppShell } from '~/web/app/layout/AppShell';
import { useRoute } from '~/web/app/router';
import { useConfigQuery } from '~/web/features/config/queries';
import { useAnalysisSessionStore } from '~/web/features/analysis/sessionStore';
import { HomePage } from '~/web/features/analysis/pages/HomePage';
import { AnalysisProgress } from '~/web/features/analysis/components/AnalysisProgress';
import { ReportPage } from '~/web/features/reports/pages/ReportPage';
import { HistoryPage } from '~/web/features/reports/pages/HistoryPage';
import { SourcesPage } from '~/web/features/sources/pages/SourcesPage';
import { SettingsDrawer } from '~/web/features/settings/components/SettingsDrawer';
import { useUiStore } from '~/web/store/uiStore';

function RouteView({ pathname }: { pathname: string }) {
  const route = useRoute();
  if (route.name === 'report') return <ReportPage key={route.reportId} reportId={route.reportId} />;
  if (route.name === 'history') return <HistoryPage />;
  if (route.name === 'sources') return <SourcesPage />;
  return <HomePage key={pathname} />;
}

export default function App() {
  const { data: config, isError, error, refetch } = useConfigQuery();
  const analyzing = useAnalysisSessionStore((state) => state.analyzing);
  const toast = useUiStore((state) => state.toast);
  const dismissToast = useUiStore((state) => state.dismissToast);
  const route = useRoute();
  const pathname = useRoutePathname();

  useEffect(() => {
    const titles: Record<string, string> = {
      home: 'PasarPilot — Business Idea & Location Research for Bandung',
      history: 'Saved reports · PasarPilot',
      sources: 'Data sources & methodology · PasarPilot',
      report: 'Research report · PasarPilot',
    };
    document.title = titles[route.name] ?? titles.home!;
  }, [route.name]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />

      {!config ? (
        <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 3, bgcolor: 'background.default' }}>
          <Card
            sx={{
              width: '100%',
              maxWidth: 480,
              p: { xs: 3.5, sm: 5 },
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 1.75,
              borderRadius: 4,
              boxShadow: 'rgba(0,0,0,0.12) 0 4px 16px',
            }}
          >
            {isError ? (
              <>
                <ErrorOutlineRoundedIcon sx={{ fontSize: 40, color: 'primary.main' }} />
                <Typography variant="h4">Could not load PasarPilot</Typography>
                <Typography variant="body2" color="text.secondary">
                  {error instanceof Error ? error.message : 'The local server did not respond.'}
                </Typography>
                <Button variant="contained" onClick={() => void refetch()} sx={{ mt: 0.5 }}>
                  Try again
                </Button>
                <Typography variant="caption" color="text.secondary">
                  Make sure the server is running with <code>bun run dev</code>.
                </Typography>
              </>
            ) : (
              <>
                <CircularProgress size={30} />
                <Typography variant="h4">Loading PasarPilot…</Typography>
                <Typography variant="body2" color="text.secondary">
                  Preparing 30 Bandung districts and research sources.
                </Typography>
              </>
            )}
          </Card>
        </Box>
      ) : (
        <>
          <AppShell>{analyzing ? <AnalysisProgress /> : <RouteView pathname={pathname} />}</AppShell>
          <SettingsDrawer />
          <Snackbar
            key={toast?.id}
            open={Boolean(toast)}
            autoHideDuration={toast?.severity === 'error' ? 9000 : 5000}
            onClose={(_, reason) => {
              if (reason !== 'clickaway') dismissToast();
            }}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          >
            {toast ? (
              <Alert
                onClose={dismissToast}
                severity={toast.severity}
                variant="filled"
                sx={{
                  maxWidth: 620,
                  alignItems: 'center',
                  boxShadow: 'rgba(0,0,0,0.16) 0 12px 30px',
                  '& .MuiAlert-message': { fontSize: '0.85rem', fontWeight: 700 },
                }}
              >
                {toast.message}
              </Alert>
            ) : undefined}
          </Snackbar>
        </>
      )}
    </ThemeProvider>
  );
}

function useRoutePathname(): string {
  const pathname = useRoute();
  return pathname.name === 'report' ? `/reports/${pathname.reportId}` : pathname.name;
}
