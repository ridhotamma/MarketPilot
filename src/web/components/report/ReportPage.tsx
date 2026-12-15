import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import ChecklistRtlRoundedIcon from '@mui/icons-material/ChecklistRtlRounded';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import PrintRoundedIcon from '@mui/icons-material/PrintRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import StorageRoundedIcon from '@mui/icons-material/StorageRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Container,
  Paper,
  Tab,
  Tabs,
} from '@mui/material';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useEffect, useMemo, useRef } from 'react';
import type { AnalysisReport } from '~/shared/types';
import { CHANNEL_LABELS } from '~/shared/types';
import { computeCogs } from '~/shared/cogs';
import { formatCurrency, formatDate, slugify } from '~/shared/format';
import { ScoreHero } from '~/web/components/report/ScoreHero';
import { REPORT_TABS, REPORT_TAB_LABELS, type ReportTab } from '~/web/components/report/tabs-config';
import { OverviewTab } from '~/web/components/report/tabs/OverviewTab';
import { TrendsTab } from '~/web/components/report/tabs/TrendsTab';
import { BuyersTab } from '~/web/components/report/tabs/BuyersTab';
import { PricingTab } from '~/web/components/report/tabs/PricingTab';
import { LocationsTab } from '~/web/components/report/tabs/LocationsTab';
import { ActionTab } from '~/web/components/report/tabs/ActionTab';
import { SourcesTab } from '~/web/components/report/tabs/SourcesTab';
import { navigate } from '~/web/router';
import { useAnalysisStore } from '~/web/store/analysisStore';
import { useAppStore } from '~/web/store/appStore';
import { useSettingsStore } from '~/web/store/settingsStore';
import { Stack, Typography } from '~/web/components/common/primitives';

const TAB_ICONS: Record<ReportTab, React.ReactElement> = {
  overview: <DashboardOutlinedIcon sx={{ fontSize: 18 }} />,
  trends: <TrendingUpRoundedIcon sx={{ fontSize: 18 }} />,
  buyers: <GroupsOutlinedIcon sx={{ fontSize: 18 }} />,
  pricing: <CalculateOutlinedIcon sx={{ fontSize: 18 }} />,
  locations: <PlaceOutlinedIcon sx={{ fontSize: 18 }} />,
  action: <ChecklistRtlRoundedIcon sx={{ fontSize: 18 }} />,
  sources: <StorageRoundedIcon sx={{ fontSize: 18 }} />,
};

export function ReportPage({ reportId }: { reportId: string }) {
  const config = useAppStore((state) => state.config)!;
  const notify = useAppStore((state) => state.notify);
  const setDrawerOpen = useSettingsStore((state) => state.setDrawerOpen);

  const report = useAnalysisStore((state) => state.report);
  const reportLoading = useAnalysisStore((state) => state.reportLoading);
  const reportError = useAnalysisStore((state) => state.reportError);
  const loadReport = useAnalysisStore((state) => state.loadReport);
  const cogsInput = useAnalysisStore((state) => state.cogsInput);
  const isEdited = useAnalysisStore((state) => state.isEdited);
  const setCogsInput = useAnalysisStore((state) => state.setCogsInput);
  const resetCogs = useAnalysisStore((state) => state.resetCogs);
  const retrying = useAnalysisStore((state) => state.retrying);
  const retryWithAI = useAnalysisStore((state) => state.retryWithAI);

  const [tabParam, setTabParam] = useQueryState('tab', parseAsStringLiteral(REPORT_TABS).withDefault('overview'));
  const tab = (REPORT_TABS as readonly string[]).includes(tabParam) ? (tabParam as ReportTab) : 'overview';
  const tabsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    void loadReport(reportId);
  }, [reportId, loadReport]);

  const activeReport = report && report.id === reportId ? report : null;
  const effectiveInput = cogsInput ?? activeReport?.cogs.input ?? null;
  const cogsResult = useMemo(() => {
    if (!activeReport || !effectiveInput) return null;
    return computeCogs({ ...effectiveInput, sellingPrice: effectiveInput.sellingPrice || activeReport.cogs.input.sellingPrice });
  }, [activeReport, effectiveInput]);

  const changeTab = (next: ReportTab) => {
    void setTabParam(next, { history: 'replace' });
    requestAnimationFrame(() => tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const startNew = () => {
    useAnalysisStore.setState({ lastBrief: null });
    navigate('/');
  };

  const handleRetry = async () => {
    const next = await retryWithAI();
    if (next) navigate(`/reports/${next.id}?tab=${tab}`, { replace: true, scroll: false });
  };

  const exportJson = () => {
    if (!activeReport || !cogsResult) return;
    const payload = {
      app: 'PasarPilot',
      version: activeReport.meta.version,
      exportedAt: new Date().toISOString(),
      brief: activeReport.brief,
      report: activeReport,
      ...(isEdited ? { liveCalculator: { note: 'User edits in the COGS calculator', input: effectiveInput, result: cogsResult } } : {}),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pasarpilot-${slugify(activeReport.brief.idea).slice(0, 42) || 'report'}-${activeReport.createdAt.slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify('Report exported as JSON.', 'success');
  };

  if (reportLoading || (!activeReport && !reportError)) {
    return (
      <Container maxWidth="md" sx={{ py: 10, display: 'grid', placeItems: 'center' }}>
        <Stack spacing={1.5} alignItems="center">
          <CircularProgress size={30} />
          <Typography variant="body2" color="text.secondary">Loading report…</Typography>
        </Stack>
      </Container>
    );
  }

  if (!activeReport || !effectiveInput || !cogsResult) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Card sx={{ p: 4, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5 }}>
          <ErrorOutlineRoundedIcon sx={{ fontSize: 36, color: 'warning.main' }} />
          <Typography variant="h4" sx={{ fontSize: '1.6rem' }}>Report not available</Typography>
          <Typography variant="body2" color="text.secondary">{reportError || 'This report may have been deleted.'}</Typography>
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={startNew}>New analysis</Button>
            <Button variant="contained" onClick={() => navigate('/history')}>Open history</Button>
          </Stack>
        </Card>
      </Container>
    );
  }

  const categoryConfig = config.categories.find((category) => category.id === activeReport.brief.categoryId);
  const categoryLabel = categoryConfig?.shortLabel ?? activeReport.brief.categoryId;
  const baseScenario = cogsResult.scenarios.find((scenario) => scenario.key === 'base') ?? cogsResult.scenarios[1];

  return (
    <Container maxWidth="lg" sx={{ pt: 2, pb: 5 }} className="pp-fade-up">
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1.5} flexWrap="wrap" useFlexGap className="no-print" sx={{ mb: 1.5 }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <Button size="small" color="inherit" startIcon={<ArrowBackRoundedIcon />} onClick={startNew}>New analysis</Button>
          <Typography variant="body2" color="text.secondary">/ Research report · {categoryLabel}</Typography>
        </Stack>
        <Stack direction="row" spacing={1}>
          <Button size="small" variant="outlined" startIcon={<DownloadRoundedIcon />} onClick={exportJson}>Export JSON</Button>
          <Button size="small" variant="outlined" startIcon={<PrintRoundedIcon />} onClick={() => window.print()}>Print / PDF</Button>
        </Stack>
      </Stack>

      <Box sx={{ mb: 2 }}>
        <Typography variant="overline" color="secondary.dark">
          Research report · {formatDate(activeReport.createdAt, { withTime: true })} · {activeReport.meta.durationMs < 1000 ? `${activeReport.meta.durationMs} ms` : `${(activeReport.meta.durationMs / 1000).toFixed(1)}s`}
        </Typography>
        <Typography variant="h2" sx={{ fontSize: { xs: '1.9rem', md: '2.65rem' }, maxWidth: '24ch', mt: 0.5, mb: 1.25 }}>
          {activeReport.brief.idea}
        </Typography>
        <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap alignItems="center">
          <Chip size="small" variant="outlined" label={activeReport.brief.city} />
          <Chip size="small" variant="outlined" label={categoryLabel} />
          {activeReport.ai.status === 'ai' ? (
            <Chip size="small" color="primary" icon={<AutoAwesomeRoundedIcon sx={{ fontSize: 14 }} />} label={`${activeReport.ai.providerName} · ${activeReport.ai.model}`} />
          ) : activeReport.ai.status === 'local-fallback' ? (
            <Chip size="small" color="warning" icon={<SmartToyOutlinedIcon sx={{ fontSize: 14 }} />} label="Local fallback" />
          ) : (
            <Chip size="small" icon={<SmartToyOutlinedIcon sx={{ fontSize: 14 }} />} label="Local engine" />
          )}
          <Chip size="small" variant="outlined" label={`Confidence: ${activeReport.confidence}`} />
          <Typography variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>
            Budget {formatCurrency(activeReport.brief.budget, { compact: true })} · {activeReport.brief.channels.map((channel) => CHANNEL_LABELS[channel]).join(', ')}
          </Typography>
        </Stack>
      </Box>

      {activeReport.ai.status === 'local-fallback' ? (
        <Alert
          severity="error"
          icon={<ErrorOutlineRoundedIcon />}
          className="no-print"
          sx={{ mb: 2 }}
          action={
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <Button size="small" color="inherit" startIcon={<SettingsOutlinedIcon />} onClick={() => setDrawerOpen(true)}>AI settings</Button>
              <Button size="small" variant="contained" color="error" startIcon={retrying ? <CircularProgress size={14} color="inherit" /> : <RefreshRoundedIcon />} onClick={() => void handleRetry()} disabled={retrying}>
                {retrying ? 'Retrying…' : 'Retry with AI'}
              </Button>
            </Stack>
          }
        >
          <AlertTitle sx={{ fontSize: '0.88rem' }}>AI analysis failed — this report was generated by the local engine.</AlertTitle>
          {activeReport.ai.error || 'The AI provider could not be reached.'}
        </Alert>
      ) : activeReport.ai.status === 'local' ? (
        <Alert
          severity="info"
          icon={<SmartToyOutlinedIcon />}
          className="no-print"
          sx={{ mb: 2 }}
          action={<Button size="small" color="inherit" startIcon={<SettingsOutlinedIcon />} onClick={() => setDrawerOpen(true)}>Configure AI</Button>}
        >
          <AlertTitle sx={{ fontSize: '0.88rem' }}>Local engine mode (no external AI).</AlertTitle>
          {activeReport.ai.note || 'Narrative sections come from category playbooks plus research signals. Add an AI provider for deeper, idea-specific analysis.'}
        </Alert>
      ) : null}

      <ScoreHero report={activeReport} result={cogsResult} isEdited={isEdited} onReset={resetCogs} />

      <Paper ref={tabsRef} className="no-print" sx={{ position: 'sticky', top: { xs: 102, md: 64 }, zIndex: 20, mt: 2.25, mb: 2.5, borderRadius: 4, border: '1px solid', borderColor: 'divider', bgcolor: 'rgba(245,240,228,0.92)', backdropFilter: 'blur(8px)', overflow: 'hidden' }}>
        <Tabs
          value={tab}
          onChange={(_, value: ReportTab) => changeTab(value)}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          aria-label="Report sections"
          sx={{ px: 0.75 }}
        >
          {REPORT_TABS.map((tabId) => (
            <Tab key={tabId} value={tabId} icon={TAB_ICONS[tabId]} iconPosition="start" label={REPORT_TAB_LABELS[tabId]} />
          ))}
        </Tabs>
      </Paper>

      <Box key={tab} className="pp-fade-up" sx={{ display: 'flex', flexDirection: 'column', gap: 2.25 }}>
        {tab === 'overview' ? <OverviewTab report={activeReport} live={{ input: effectiveInput, result: cogsResult, isEdited, onReset: resetCogs }} onNavigate={changeTab} /> : null}
        {tab === 'trends' ? <TrendsTab report={activeReport} onNavigate={changeTab} /> : null}
        {tab === 'buyers' ? <BuyersTab report={activeReport} /> : null}
        {tab === 'pricing' ? (
          <PricingTab report={activeReport} cogsInput={effectiveInput} cogsResult={cogsResult} isEdited={isEdited} categoryConfig={categoryConfig} onChange={setCogsInput} onReset={resetCogs} />
        ) : null}
        {tab === 'locations' ? <LocationsTab report={activeReport} /> : null}
        {tab === 'action' ? <ActionTab report={activeReport} /> : null}
        {tab === 'sources' ? <SourcesTab report={activeReport} /> : null}
      </Box>

      <Box sx={{ mt: 3.5, pt: 2, borderTop: '1px solid', borderColor: 'divider', display: 'flex', flexDirection: 'column', gap: 0.4 }}>
        <Typography variant="caption" color="text.secondary">
          <strong>PasarPilot v{activeReport.meta.version}</strong> — generated {formatDate(activeReport.createdAt, { withTime: true })} · {activeReport.research.signals.length} signals from {activeReport.research.momentum.sourceCount} sources · engine: {activeReport.engine === 'hybrid' ? 'AI + deterministic calculator' : 'deterministic local engine'}.
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Cost, price, and demand figures are planning assumptions that must be validated in the field. Not financial advice or a profit guarantee.
        </Typography>
      </Box>
    </Container>
  );
}
