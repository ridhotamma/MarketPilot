import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
  CssBaseline,
  Snackbar,
  ThemeProvider,
} from '@mui/material';
import { useEffect } from 'react';
import { theme } from '~/web/theme';
import { AppShell } from '~/web/components/layout/AppShell';
import { HomePage } from '~/web/components/home/HomePage';
import { AnalysisProgress } from '~/web/components/home/AnalysisProgress';
import { ReportPage } from '~/web/components/report/ReportPage';
import { HistoryPage } from '~/web/components/history/HistoryPage';
import { SourcesPage } from '~/web/components/sources/SourcesPage';
import { SettingsDrawer } from '~/web/components/settings/SettingsDrawer';
import { useRoute } from '~/web/router';
import { useAppStore } from '~/web/store/appStore';
import { useAnalysisStore } from '~/web/store/analysisStore';
import { useReportsStore } from '~/web/store/reportsStore';
import { useSettingsStore } from '~/web/store/settingsStore';
import { Stack, Typography } from '~/web/components/common/primitives';

function RouteView() {
  const route = useRoute();
  if (route.name === 'report') return <ReportPage reportId={route.reportId} />;
  if (route.name === 'history') return <HistoryPage />;
  if (route.name === 'sources') return <SourcesPage />;
  return <HomePage />;
}

export default function App() {
  const config = useAppStore((state) => state.config);
  const configLoading = useAppStore((state) => state.configLoading);
  const configError = useAppStore((state) => state.configError);
  const toast = useAppStore((state) => state.toast);
  const loadConfig = useAppStore((state) => state.loadConfig);
  const dismissToast = useAppStore((state) => state.dismissToast);
  const analyzing = useAnalysisStore((state) => state.analyzing);
  const route = useRoute();

  useEffect(() => {
    void loadConfig();
    useSettingsStore.getState().hydrate();
    void useReportsStore.getState().fetchAll();
  }, [loadConfig]);

  useEffect(() => {
    const titles: Record<string, string> = {
      home: 'PasarPilot — Business Idea & Location Research for Bandung',
      history: 'Saved reports · PasarPilot',
      sources: 'Data sources & methodology · PasarPilot',
      report: 'Research report · PasarPilot',
    };
    document.title = titles[route.name] ?? titles.home!;
  }, [route]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />

      {!config ? (
        <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 3 }}>
          <Card sx={{ width: '100%', maxWidth: 480, p: 4, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5, borderRadius: 5, boxShadow: '0 32px 70px -34px rgba(12,43,33,0.5)' }}>
            {configError ? (
              <>
                <ErrorOutlineRoundedIcon sx={{ fontSize: 38, color: 'secondary.main' }} />
                <Typography variant="h4" sx={{ fontSize: '1.55rem' }}>Could not load PasarPilot</Typography>
                <Typography variant="body2" color="text.secondary">{configError}</Typography>
                <Button variant="contained" onClick={() => void loadConfig()} sx={{ mt: 0.5 }}>Try again</Button>
                <Typography variant="caption" color="text.secondary">Make sure the server is running with <code>bun run dev</code>.</Typography>
              </>
            ) : (
              <>
                <CircularProgress size={30} />
                <Typography variant="h4" sx={{ fontSize: '1.55rem' }}>Loading PasarPilot…</Typography>
                <Typography variant="body2" color="text.secondary">{configLoading ? 'Preparing 30 Bandung districts and research sources.' : ''}</Typography>
              </>
            )}
          </Card>
        </Box>
      ) : (
        <>
          <AppShell>{analyzing ? <AnalysisProgress /> : <RouteView />}</AppShell>
          <SettingsDrawer />
          <Snackbar
            key={toast?.id}
            open={Boolean(toast)}
            autoHideDuration={toast?.severity === 'error' ? 9000 : 5000}
            onClose={(_, reason) => { if (reason !== 'clickaway') dismissToast(); }}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          >
            {toast ? (
              <Alert onClose={dismissToast} severity={toast.severity} variant="filled" sx={{ maxWidth: 620, boxShadow: '0 20px 50px -22px rgba(12,43,33,0.6)', alignItems: 'center', '& .MuiAlert-message': { fontSize: '0.85rem', fontWeight: 600 } }}>
                {toast.message}
              </Alert>
            ) : undefined}
          </Snackbar>
        </>
      )}
    </ThemeProvider>
  );
}
