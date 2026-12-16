import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import { Alert, AlertTitle, Box, Button, CircularProgress, Stack, Tab, Tabs, Typography } from '@mui/material';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useEffect, useMemo, useRef, useState } from 'react';
import { computeEconomics } from '~/shared/economics';
import { CHANNEL_LABELS, type AnalysisReport, type CostModelInput } from '~/shared/types';
import { formatAmount, formatDate, slugify } from '~/shared/format';
import { navigate } from '~/web/app/router';
import { printHideSx } from '~/web/app/theme';
import { PageContainer } from '~/web/components/ui/PageContainer';
import { EmptyState, LoadingState } from '~/web/components/ui/StateViews';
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

  if (isLoading) {
    return <LoadingState label="Loading report…" />;
  }

  if (isError || !report || !effectiveInput || !economicsResult) {
    return (
      <PageContainer sx={{ py: { xs: 4, md: 6 }, maxWidth: 620 }}>
        <EmptyState
          art="notfound"
          title="Report not available"
          text={error instanceof Error ? error.message : 'This report may have been deleted.'}
          action={
            <Stack direction="row" spacing={1}>
              <Button variant="outlined" onClick={startNew}>
                New analysis
              </Button>
              <Button variant="contained" onClick={() => navigate('/history')}>
                History
              </Button>
            </Stack>
          }
        />
      </PageContainer>
    );
  }

  const activeReport: AnalysisReport = report;
  const categoryConfig = config.categories.find((category) => category.id === activeReport.brief.categoryId);
  const categoryLabel = categoryConfig?.shortLabel ?? activeReport.brief.categoryId;
  const resetCostModel = () => setCostModelDraft(null);
  const aiLabel =
    activeReport.ai.status === 'ai'
      ? `${activeReport.ai.providerName} · ${activeReport.ai.model}`
      : activeReport.ai.status === 'local-fallback'
        ? 'Local fallback'
        : 'Local engine';

  return (
    <PageContainer sx={{ py: { xs: 2.5, md: 4 }, pb: { xs: 5, md: 7 } }}>
      <Stack
        direction="row"
        sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap', mb: 1, ...printHideSx }}
      >
        <Button
          variant="text"
          color="inherit"
          startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 17 }} />}
          onClick={startNew}
          sx={{ ml: -0.75, color: 'text.secondary' }}
        >
          New analysis
        </Button>
        <Stack direction="row" spacing={0.5}>
          <Button variant="text" color="inherit" onClick={exportJson} sx={{ color: 'text.secondary' }}>
            Export JSON
          </Button>
          <Button variant="text" color="inherit" onClick={() => window.print()} sx={{ color: 'text.secondary' }}>
            Print
          </Button>
        </Stack>
      </Stack>

      <Box sx={{ mb: 2.5 }}>
        <Typography
          component="h1"
          sx={{
            fontWeight: 650,
            fontSize: { xs: '1.35rem', sm: '1.55rem', md: '1.7rem' },
            lineHeight: 1.25,
            letterSpacing: '-0.025em',
            color: 'text.primary',
            maxWidth: 920,
          }}
        >
          {activeReport.brief.idea}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
          {formatDate(activeReport.createdAt, { withTime: true })} · {categoryLabel} · {activeReport.brief.location} · Budget{' '}
          {formatAmount(activeReport.brief.budget, { compact: true })} ·{' '}
          {activeReport.brief.channels.map((channel) => CHANNEL_LABELS[channel]).join(', ')} · {aiLabel}
        </Typography>
      </Box>

      {activeReport.ai.status === 'local-fallback' ? (
        <Alert
          severity="error"
          sx={{ mb: 2, ...printHideSx }}
          action={
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <Button variant="outlined" onClick={() => setDrawerOpen(true)}>
                AI settings
              </Button>
              <Button
                variant="contained"
                color="error"
                startIcon={retryMutation.isPending ? <CircularProgress size={13} color="inherit" /> : undefined}
                onClick={() => void handleRetry()}
                disabled={retryMutation.isPending}
              >
                {retryMutation.isPending ? 'Retrying…' : 'Retry with AI'}
              </Button>
            </Stack>
          }
        >
          <AlertTitle sx={{ fontSize: '0.84rem', fontWeight: 600 }}>
            AI analysis failed — generated with the local engine.
          </AlertTitle>
          {activeReport.ai.error || 'The AI provider could not be reached.'}
        </Alert>
      ) : null}

      <ScoreHero report={activeReport} result={economicsResult} isEdited={isEdited} onReset={resetCostModel} />

      <Box
        ref={tabsRef}
        sx={{
          position: 'sticky',
          top: { xs: 52, md: 0 },
          zIndex: 20,
          mt: 2,
          mb: 2.5,
          bgcolor: 'background.default',
          borderBottom: '1px solid',
          borderColor: 'divider',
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
        >
          {REPORT_TABS.map((tabId) => (
            <Tab key={tabId} value={tabId} label={REPORT_TAB_LABELS[tabId]} />
          ))}
        </Tabs>
      </Box>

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
        sx={{ mt: 4, pt: 2, borderTop: '1px solid', borderColor: 'divider', display: 'flex', flexDirection: 'column', gap: 0.4 }}
      >
        <Typography variant="caption" color="text.secondary">
          MarketPilot v{activeReport.meta.version} · {activeReport.research.signals.length} signals from{' '}
          {activeReport.research.momentum.sourceCount} sources ·{' '}
          {activeReport.engine === 'hybrid' ? 'AI + deterministic calculator' : 'local engine'}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Cost, price, and demand figures are planning assumptions that need field validation. Not financial advice.
        </Typography>
      </Box>
    </PageContainer>
  );
}
