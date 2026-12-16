import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import ChecklistRtlRoundedIcon from '@mui/icons-material/ChecklistRtlRounded';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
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
import { Alert, AlertTitle, Box, Button, Card, Chip, CircularProgress, Paper, Stack, Tab, Tabs, Typography } from '@mui/material';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useEffect, useMemo, useRef, useState } from 'react';
import { computeEconomics } from '~/shared/economics';
import { CHANNEL_LABELS, type AnalysisReport, type CostModelInput } from '~/shared/types';
import { formatAmount, formatDate, slugify } from '~/shared/format';
import { navigate } from '~/web/app/router';
import { displayFont, printHideSx } from '~/web/app/theme';
import { PageContainer } from '~/web/components/ui/PageContainer';
import { useAnalysisSessionStore } from '~/web/features/analysis/sessionStore';
import { useRetryReportMutation } from '~/web/features/analysis/mutations';
import { useConfigQuery } from '~/web/features/config/queries';
import { useReportQuery } from '~/web/features/reports/queries';
import { useSettingsStore } from '~/web/features/settings/store';
import { useUiStore } from '~/web/store/uiStore';
import { REPORT_TABS, REPORT_TAB_LABELS, type ReportTab } from '~/web/features/reports/components/tabs-config';
import { ActionTab } from '~/web/features/reports/components/tabs/ActionTab';
import { BuyersTab } from '~/web/features/reports/components/tabs/BuyersTab';
import { LocationsTab } from '~/web/features/reports/components/tabs/LocationsTab';
import { OverviewTab } from '~/web/features/reports/components/tabs/OverviewTab';
import { PricingTab } from '~/web/features/reports/components/tabs/PricingTab';
import { ScoreHero } from '~/web/features/reports/components/ScoreHero';
import { SourcesTab } from '~/web/features/reports/components/tabs/SourcesTab';
import { TrendsTab } from '~/web/features/reports/components/tabs/TrendsTab';

const TAB_ICONS: Record<ReportTab, React.ReactElement> = {
  overview: <DashboardOutlinedIcon sx={{ fontSize: 17 }} />,
  trends: <TrendingUpRoundedIcon sx={{ fontSize: 17 }} />,
  buyers: <GroupsOutlinedIcon sx={{ fontSize: 17 }} />,
  pricing: <CalculateOutlinedIcon sx={{ fontSize: 17 }} />,
  locations: <PlaceOutlinedIcon sx={{ fontSize: 17 }} />,
  action: <ChecklistRtlRoundedIcon sx={{ fontSize: 17 }} />,
  sources: <StorageRoundedIcon sx={{ fontSize: 17 }} />,
};

export function ReportPage({ reportId }: { reportId: string }) {
  const config = useConfigQuery().data!;
  const notify = useUiStore((state) => state.notify);
  const setDrawerOpen = useSettingsStore((state) => state.setDrawerOpen);
  const { data: report, isLoading, isError, error } = useReportQuery(reportId);
  const retryMutation = useRetryReportMutation();
  const [costModelDraft, setCostModelDraft] = useState<CostModelInput | null>(null);
  const [tabParam, setTabParam] = useQueryState('tab', parseAsStringLiteral(REPORT_TABS).withDefault('overview'));
  const tab = (REPORT_TABS as readonly string[]).includes(tabParam) ? (tabParam as ReportTab) : 'overview';
  const tabsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setCostModelDraft(null);
  }, [reportId]);

  const effectiveInput = costModelDraft ?? report?.economics.input ?? null;
  const isEdited = costModelDraft !== null;
  const economicsResult = useMemo(() => {
    if (!report || !effectiveInput) return null;
    return computeEconomics(effectiveInput);
  }, [report, effectiveInput]);

  const changeTab = (next: ReportTab) => {
    void setTabParam(next);
    requestAnimationFrame(() => tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const startNew = () => {
    useAnalysisSessionStore.getState().clearBrief();
    navigate('/');
  };

  const handleRetry = async () => {
    if (!report) return;
    const next = await retryMutation.mutateAsync(report).catch(() => null);
    if (next) navigate(`/reports/${next.id}?tab=${tab}`, { replace: true, scroll: false });
  };

  const exportJson = () => {
    if (!report || !effectiveInput || !economicsResult) return;
    const payload = {
      app: 'MarketPilot',
      version: report.meta.version,
      exportedAt: new Date().toISOString(),
      brief: report.brief,
      report,
      ...(isEdited
        ? { liveCalculator: { note: 'User edits in the cost calculator', input: effectiveInput, result: economicsResult } }
        : {}),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `marketpilot-${slugify(report.brief.idea).slice(0, 42) || 'report'}-${report.createdAt.slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify('Report exported as JSON.', 'success');
  };

  if (isLoading || (!report && !isError)) {
    return (
      <PageContainer sx={{ py: { xs: 6, md: 8 }, display: 'grid', placeItems: 'center' }}>
        <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
          <CircularProgress size={30} />
          <Typography variant="body2" color="text.secondary">
            Loading report…
          </Typography>
        </Stack>
      </PageContainer>
    );
  }

  if (!report || !effectiveInput || !economicsResult) {
    return (
      <PageContainer sx={{ py: { xs: 5, md: 7 }, maxWidth: 600 }}>
        <Card sx={{ p: 3.5, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5 }}>
          <ErrorOutlineRoundedIcon sx={{ fontSize: 38, color: 'primary.main' }} />
          <Typography variant="h4">Report not available</Typography>
          <Typography variant="body2" color="text.secondary">
            {error instanceof Error ? error.message : 'This report may have been deleted.'}
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={startNew}>
              New analysis
            </Button>
            <Button variant="contained" onClick={() => navigate('/history')}>
              Open history
            </Button>
          </Stack>
        </Card>
      </PageContainer>
    );
  }

  const activeReport: AnalysisReport = report;
  const categoryConfig = config.categories.find((category) => category.id === activeReport.brief.categoryId);
  const categoryLabel = categoryConfig?.shortLabel ?? activeReport.brief.categoryId;
  const resetCostModel = () => setCostModelDraft(null);

  return (
    <PageContainer sx={{ py: { xs: 2.5, md: 3.5 }, pb: { xs: 4, md: 5 } }}>
      <Stack
        direction="row"
        sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap', mb: 1.5, ...printHideSx }}
      >
        <Button
          size="small"
          color="inherit"
          startIcon={<ArrowBackRoundedIcon />}
          onClick={startNew}
          sx={{ pl: 0, minHeight: 28, py: 0.25 }}
        >
          New analysis
        </Button>
        <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap' }}>
          <Button size="small" variant="outlined" startIcon={<DownloadRoundedIcon />} onClick={exportJson} sx={{ minHeight: 32 }}>
            Export JSON
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<PrintRoundedIcon />}
            onClick={() => window.print()}
            sx={{ minHeight: 32 }}
          >
            Print / PDF
          </Button>
        </Stack>
      </Stack>

      <Box sx={{ mb: 2 }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: '0.68rem' }}>
          {formatDate(activeReport.createdAt, { withTime: true })} ·{' '}
          {activeReport.meta.durationMs < 1000
            ? `${activeReport.meta.durationMs} ms`
            : `${(activeReport.meta.durationMs / 1000).toFixed(1)}s`}{' '}
          · {categoryLabel}
        </Typography>
        <Typography
          component="h1"
          sx={{
            fontFamily: displayFont,
            fontWeight: 800,
            fontSize: { xs: '1.3rem', sm: '1.55rem', md: '1.75rem' },
            lineHeight: 1.22,
            letterSpacing: '-0.015em',
            color: 'text.primary',
            maxWidth: 980,
            mt: 0.5,
            mb: 1,
          }}
        >
          {activeReport.brief.idea}
        </Typography>
        <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
          <Chip size="small" variant="outlined" label={activeReport.brief.location} />
          <Chip size="small" variant="outlined" label={categoryLabel} />
          {activeReport.ai.status === 'ai' ? (
            <Chip
              size="small"
              color="primary"
              icon={<AutoAwesomeRoundedIcon sx={{ fontSize: 13 }} />}
              label={`${activeReport.ai.providerName} · ${activeReport.ai.model}`}
            />
          ) : activeReport.ai.status === 'local-fallback' ? (
            <Chip size="small" color="warning" icon={<SmartToyOutlinedIcon sx={{ fontSize: 13 }} />} label="Local fallback" />
          ) : (
            <Chip size="small" variant="outlined" icon={<SmartToyOutlinedIcon sx={{ fontSize: 13 }} />} label="Local engine" />
          )}
          <Chip size="small" variant="outlined" label={`Confidence: ${activeReport.confidence}`} />
          <Typography variant="caption" color="text.secondary" sx={{ ml: 0.5, fontSize: '0.68rem' }}>
            Budget {formatAmount(activeReport.brief.budget, { compact: true })} ·{' '}
            {activeReport.brief.channels.map((channel) => CHANNEL_LABELS[channel]).join(', ')}
          </Typography>
        </Stack>
      </Box>

      {activeReport.ai.status === 'local-fallback' ? (
        <Alert
          severity="error"
          icon={<ErrorOutlineRoundedIcon />}
          sx={{ mb: 1.5, ...printHideSx, fontSize: '0.8rem' }}
          action={
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <Button size="small" color="inherit" startIcon={<SettingsOutlinedIcon />} onClick={() => setDrawerOpen(true)}>
                AI settings
              </Button>
              <Button
                size="small"
                variant="contained"
                color="error"
                startIcon={retryMutation.isPending ? <CircularProgress size={14} color="inherit" /> : <RefreshRoundedIcon />}
                onClick={() => void handleRetry()}
                disabled={retryMutation.isPending}
              >
                {retryMutation.isPending ? 'Retrying…' : 'Retry with AI'}
              </Button>
            </Stack>
          }
        >
          <AlertTitle sx={{ fontSize: '0.88rem' }}>
            AI analysis failed — this report was generated by the local engine.
          </AlertTitle>
          {activeReport.ai.error || 'The AI provider could not be reached.'}
        </Alert>
      ) : activeReport.ai.status === 'local' ? (
        <Alert
          severity="info"
          icon={<SmartToyOutlinedIcon />}
          sx={{ mb: 1.5, ...printHideSx, fontSize: '0.8rem' }}
          action={
            <Button size="small" color="inherit" startIcon={<SettingsOutlinedIcon />} onClick={() => setDrawerOpen(true)}>
              Configure AI
            </Button>
          }
        >
          <AlertTitle sx={{ fontSize: '0.88rem' }}>Local engine mode (no external AI).</AlertTitle>
          {activeReport.ai.note ||
            'Narrative sections come from business-model templates plus research signals. Add an AI provider for deeper, idea-specific analysis.'}
        </Alert>
      ) : null}

      <ScoreHero report={activeReport} result={economicsResult} isEdited={isEdited} onReset={resetCostModel} />

      <Paper
        ref={tabsRef}
        sx={{
          position: 'sticky',
          top: 56,
          zIndex: 20,
          mt: 2,
          mb: 2.5,
          borderRadius: 2,
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          boxShadow: 'none',
          p: 0.5,
          overflow: 'hidden',
          ...printHideSx,
        }}
      >
        <Tabs
          value={tab}
          onChange={(_, value: ReportTab) => changeTab(value)}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          aria-label="Report sections"
          slotProps={{ indicator: { style: { display: 'none' } } }}
          sx={{
            minHeight: 42,
            '& .MuiTabs-flexContainer': { gap: 0.5 },
            '& .MuiTab-root': {
              borderRadius: 1.5,
              minHeight: 36,
              px: 1.75,
              color: 'text.secondary',
              fontWeight: 700,
              fontSize: '0.72rem',
              '&.Mui-selected': {
                bgcolor: 'primary.main',
                color: '#fff',
                '& .MuiSvgIcon-root': { color: '#fff' },
              },
              '&:hover': { color: 'primary.main' },
            },
          }}
        >
          {REPORT_TABS.map((tabId) => (
            <Tab key={tabId} value={tabId} icon={TAB_ICONS[tabId]} iconPosition="start" label={REPORT_TAB_LABELS[tabId]} />
          ))}
        </Tabs>
      </Paper>

      <Box key={tab} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        {tab === 'overview' ? (
          <OverviewTab
            report={activeReport}
            live={{ result: economicsResult, isEdited, onReset: resetCostModel }}
            onNavigate={changeTab}
          />
        ) : null}
        {tab === 'trends' ? <TrendsTab report={activeReport} onNavigate={changeTab} /> : null}
        {tab === 'buyers' ? <BuyersTab report={activeReport} /> : null}
        {tab === 'pricing' ? (
          <PricingTab
            report={activeReport}
            costModelInput={effectiveInput}
            costModelResult={economicsResult}
            isEdited={isEdited}
            categoryConfig={categoryConfig}
            onChange={setCostModelDraft}
            onReset={resetCostModel}
          />
        ) : null}
        {tab === 'locations' ? <LocationsTab report={activeReport} /> : null}
        {tab === 'action' ? <ActionTab report={activeReport} /> : null}
        {tab === 'sources' ? <SourcesTab report={activeReport} /> : null}
      </Box>

      <Box
        sx={{ mt: 4, pt: 2, borderTop: '1px solid', borderColor: 'divider', display: 'flex', flexDirection: 'column', gap: 0.35 }}
      >
        <Typography variant="caption" color="text.secondary">
          <strong>MarketPilot v{activeReport.meta.version}</strong> — generated{' '}
          {formatDate(activeReport.createdAt, { withTime: true })} · {activeReport.research.signals.length} signals from{' '}
          {activeReport.research.momentum.sourceCount} sources · engine:{' '}
          {activeReport.engine === 'hybrid' ? 'AI + deterministic calculator' : 'deterministic local engine'}.
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Cost, price, and demand figures are planning assumptions that must be validated in the field. Not financial advice or a
          profit guarantee.
        </Typography>
      </Box>
    </PageContainer>
  );
}
