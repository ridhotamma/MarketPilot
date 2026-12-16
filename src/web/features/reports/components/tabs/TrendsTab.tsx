import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import { Box, Button, Card, Chip, Divider, Stack, Typography } from '@mui/material';
import type { AnalysisReport, RiskSeverity } from '~/shared/types';
import { formatNumber, truncate } from '~/shared/format';
import { BulletList } from '~/web/components/ui/BulletList';
import { SectionHeading } from '~/web/components/ui/SectionHeading';
import { SignalList } from '~/web/components/ui/SignalList';
import { EmptyState } from '~/web/components/ui/StateViews';
import type { ReportTab } from '~/web/features/reports/components/tabs-config';
import { Strong } from '~/web/components/ui/Strong';

const SEVERITY_COLOR: Record<RiskSeverity, 'error' | 'warning' | 'success'> = {
  high: 'error',
  medium: 'warning',
  low: 'success',
};
const SEVERITY_LABEL: Record<RiskSeverity, string> = { high: 'High', medium: 'Medium', low: 'Low' };

export function TrendsTab({ report, onNavigate }: { report: AnalysisReport; onNavigate: (tab: ReportTab) => void }) {
  const { trend, research } = report;
  const signalById = new Map(research.signals.map((signal) => [signal.id, signal]));
  const matchedTrends = research.trendKeywords.filter((trendKeyword) => trendKeyword.matched);
  const generalTrends = research.trendKeywords.filter((trendKeyword) => !trendKeyword.matched);
  const stageColor =
    trend.stage === 'Growing'
      ? 'success'
      : trend.stage === 'Declining'
        ? 'error'
        : trend.stage === 'Emerging'
          ? 'warning'
          : 'default';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <SectionHeading
        title="What is happening"
        accent="in the market?"
        subtitle={`Momentum combines relevant signals, recency, source diversity, and Google Trends (${research.regionCode}) matches.`}
      />

      <Box
        sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.25fr) minmax(0, 0.75fr)' }, gap: 2 }}
      >
        <Card
          sx={{
            p: 2.25,
            display: 'flex',
            alignItems: 'center',
            gap: { xs: 2, sm: 3 },
            flexDirection: { xs: 'column', sm: 'row' },
          }}
        >
          <Box sx={{ flexShrink: 0 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              Trend score
            </Typography>
            <Typography sx={{ fontSize: '2.25rem', fontWeight: 650, lineHeight: 1.05, letterSpacing: '-0.04em' }}>
              {trend.score}
            </Typography>
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', mb: 1 }}>
              <Chip
                size="small"
                variant="outlined"
                color={stageColor as 'success' | 'error' | 'warning' | 'default'}
                icon={<TrendingUpRoundedIcon sx={{ fontSize: 14 }} />}
                label={trend.stage}
              />
              <Chip size="small" variant="outlined" label={`Confidence: ${report.confidence}`} />
            </Stack>
            <Typography variant="body2" color="text.secondary">
              {trend.verdict || 'Trend analysis is not available.'}
            </Typography>
          </Box>
        </Card>

        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1.25 }}>
          {[
            { value: formatNumber(trend.momentum.signalCount), label: 'signals' },
            { value: formatNumber(trend.momentum.recent30dCount), label: 'last 30 days' },
            { value: formatNumber(trend.momentum.sourceCount), label: 'sources' },
            { value: formatNumber(trend.momentum.matchedTrendCount), label: 'trend matches' },
          ].map((stat) => (
            <Card key={stat.label} sx={{ p: 1.5 }}>
              <Typography sx={{ fontSize: '1.2rem', fontWeight: 600, lineHeight: 1.2 }}>{stat.value}</Typography>
              <Typography variant="caption" color="text.secondary">
                {stat.label}
              </Typography>
            </Card>
          ))}
        </Box>
      </Box>

      {research.queryTerms.length > 0 ? (
        <Stack direction="row" spacing={0.75} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
            Queries:
          </Typography>
          {research.queryTerms.map((query) => (
            <Chip key={query} size="small" variant="outlined" label={query} />
          ))}
        </Stack>
      ) : null}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.04fr) minmax(0, 0.96fr)' },
          gap: 2,
          alignItems: 'start',
        }}
      >
        <Card sx={{ p: 2.25 }}>
          <Typography variant="h6">Trend drivers</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, mb: 1.25 }}>
            Evidence behind the assessment — each item cites a signal or observation.
          </Typography>
          {trend.drivers.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No trend drivers identified.
            </Typography>
          ) : (
            <Stack divider={<Divider flexItem />} spacing={0}>
              {trend.drivers.map((driver, index) => (
                <Box key={index} sx={{ py: 1.4 }}>
                  <Typography variant="body2" sx={{ fontWeight: 500, lineHeight: 1.45 }}>
                    {driver.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.35 }}>
                    {driver.detail}
                  </Typography>
                  <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', mt: 0.75 }}>
                    {driver.sourceIds.length > 0 ? (
                      driver.sourceIds.map((id) => {
                        const signal = signalById.get(id);
                        if (!signal) return null;
                        return (
                          <Chip
                            key={id}
                            size="small"
                            variant="outlined"
                            component="a"
                            href={signal.url || undefined}
                            target="_blank"
                            rel="noopener noreferrer"
                            clickable={Boolean(signal.url)}
                            label={`${signal.sourceName} · ${signal.id}`}
                            icon={<OpenInNewRoundedIcon sx={{ fontSize: 12 }} />}
                          />
                        );
                      })
                    ) : (
                      <Typography variant="caption" color="text.secondary">
                        Location observation / template benchmark
                      </Typography>
                    )}
                  </Stack>
                </Box>
              ))}
            </Stack>
          )}
        </Card>

        <Stack spacing={2}>
          <Card sx={{ p: 2.25 }}>
            <Typography variant="h6">Opportunities</Typography>
            <Box sx={{ mt: 1 }}>
              <BulletList items={trend.opportunities} />
            </Box>
          </Card>
          <Card sx={{ p: 2.25 }}>
            <Typography variant="h6">Risks to anticipate</Typography>
            <Stack spacing={1.25} sx={{ mt: 1 }}>
              {trend.risks.map((risk, index) => (
                <Box key={index} sx={{ p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 0.5 }}>
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
                      <ShieldOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {risk.title}
                      </Typography>
                    </Stack>
                    <Chip
                      size="small"
                      variant="outlined"
                      color={SEVERITY_COLOR[risk.severity]}
                      label={SEVERITY_LABEL[risk.severity]}
                    />
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    {risk.detail}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
                    <Strong>Mitigation:</Strong> {risk.mitigation}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Card>
        </Stack>
      </Box>

      <Card sx={{ p: 2.25 }}>
        <Stack
          direction="row"
          sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mb: 1.25 }}
        >
          <Typography variant="h6">Google Trends ({research.regionCode})</Typography>
          <Chip
            size="small"
            color={research.trendsStatus === 'ok' ? 'success' : 'warning'}
            label={research.trendsStatus === 'ok' ? 'Available' : 'Unavailable'}
            variant="outlined"
          />
        </Stack>

        {matchedTrends.length > 0 ? (
          <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', mb: 1.5 }}>
            {matchedTrends.map((keyword) => (
              <Chip
                key={keyword.keyword}
                size="small"
                color="primary"
                label={`${keyword.keyword}${keyword.approxTraffic ? ` · ${keyword.approxTraffic}` : ''}`}
              />
            ))}
          </Stack>
        ) : (
          <EmptyState
            art="research-empty"
            inline
            compact
            title="No matching trending topic today"
            text="That is normal for a local niche. News signals and location observations remain the primary evidence."
            sx={{ mb: 1.5 }}
          />
        )}

        {generalTrends.length > 0 ? (
          <Box sx={{ mb: 1.5 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.6 }}>
              General trends in {research.regionCode}
            </Typography>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
              {generalTrends.slice(0, 12).map((trendKeyword) => (
                <Chip
                  key={trendKeyword.keyword}
                  size="small"
                  variant="outlined"
                  label={`${trendKeyword.keyword}${trendKeyword.approxTraffic ? ` · ${trendKeyword.approxTraffic}` : ''}`}
                />
              ))}
            </Stack>
          </Box>
        ) : null}

        {research.topKeywords.length > 0 ? (
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.6 }}>
              Keywords in signals
            </Typography>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
              {research.topKeywords.map((keyword) => (
                <Chip
                  key={keyword.word}
                  size="small"
                  label={`${keyword.word} ×${keyword.count}`}
                  sx={{ bgcolor: 'background.default' }}
                />
              ))}
            </Stack>
          </Box>
        ) : null}
      </Card>

      <Card sx={{ p: 2.25 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mb: 1 }}>
          <Box>
            <Typography variant="h6">Top research signals</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
              {research.signals.length > 0
                ? `Showing ${Math.min(6, research.signals.length)} of ${research.signals.length} signals.`
                : 'No matching news signals were found during research.'}
            </Typography>
          </Box>
          <Button
            variant="text"
            endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 15 }} />}
            onClick={() => onNavigate('sources')}
          >
            All signals & sources
          </Button>
        </Stack>
        {research.signals.length === 0 ? (
          <EmptyState
            art="research-empty"
            inline
            compact
            title="No news signals found"
            text={
              research.notes[0] ??
              'The trend analysis relies on location observations and business-model benchmarks. Add manual signals and analyze again.'
            }
          />
        ) : (
          <>
            <SignalList signals={research.signals} limit={6} />
            {research.signals.length > 6 ? (
              <Button
                variant="text"
                endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 15 }} />}
                onClick={() => onNavigate('sources')}
                sx={{ mt: 1 }}
              >
                View {research.signals.length - 6} more signals
              </Button>
            ) : null}
          </>
        )}
        {research.signals.length > 0 && research.signals[0]?.publishedAt ? (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            Latest: {truncate(research.signals[0].title, 100)}
          </Typography>
        ) : null}
      </Card>
    </Box>
  );
}
