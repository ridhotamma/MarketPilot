import { Alert, Box, CssBaseline, Snackbar, ThemeProvider } from '@mui/material';
import { useEffect } from 'react';
import { theme } from '~/web/app/theme';
import { AppShell } from '~/web/app/layout/AppShell';
import { useRoute, type Route } from '~/web/app/router';
import { useConfigQuery } from '~/web/features/config/queries';
import { useAnalysisSessionStore } from '~/web/features/analysis/sessionStore';
import { HomePage } from '~/web/features/analysis/pages/HomePage';
import { AnalysisProgress } from '~/web/features/analysis/components/AnalysisProgress';
import { ReportPage } from '~/web/features/reports/pages/ReportPage';
import { HistoryPage } from '~/web/features/reports/pages/HistoryPage';
import { SourcesPage } from '~/web/features/sources/pages/SourcesPage';
import { SettingsDrawer } from '~/web/features/settings/components/SettingsDrawer';
import { ErrorState, LoadingState } from '~/web/components/ui/StateViews';
import { useUiStore } from '~/web/store/uiStore';

const PAGE_TITLES: Record<Route['name'], string> = {
  home: 'MarketPilot — Business & Location Research Copilot',
  history: 'Saved reports · MarketPilot',
  sources: 'Data sources & methodology · MarketPilot',
  report: 'Research report · MarketPilot',
};

function RouteView({ route }: { route: Route }) {
  if (route.name === 'report') return <ReportPage key={route.reportId} reportId={route.reportId} />;
  if (route.name === 'history') return <HistoryPage />;
  if (route.name === 'sources') return <SourcesPage />;
  return <HomePage />;
}

export default function App() {
  const { data: config, isError, error, refetch } = useConfigQuery();
  const analyzing = useAnalysisSessionStore((state) => state.analyzing);
  const toast = useUiStore((state) => state.toast);
  const dismissToast = useUiStore((state) => state.dismissToast);
  const route = useRoute();

  useEffect(() => {
    document.title = PAGE_TITLES[route.name];
  }, [route.name]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />

      {!config ? (
        isError ? (
          <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', px: 2 }}>
            <ErrorState
              error={error}
              title="Could not load MarketPilot"
              text={error instanceof Error ? error.message : 'Make sure the local server is running.'}
              onRetry={() => void refetch()}
            />
          </Box>
        ) : (
          <LoadingState fullScreen label="Loading MarketPilot…" />
        )
      ) : (
        <>
          <AppShell>{analyzing ? <AnalysisProgress /> : <RouteView route={route} />}</AppShell>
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
                sx={{ maxWidth: 620, boxShadow: '0 8px 28px rgba(0,0,0,0.12)', fontSize: '0.84rem' }}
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
