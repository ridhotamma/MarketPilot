import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import { Alert, Box, Button, Card, Chip, Stack, Typography } from '@mui/material';
import type { AnalysisReport, RiskSeverity } from '~/shared/types';
import { formatNumber, truncate } from '~/shared/format';
import { SectionHeading } from '~/web/components/ui/SectionHeading';
import { ScoreRing } from '~/web/components/ui/ScoreRing';
import { SignalList } from '~/web/components/ui/SignalList';
import type { ReportTab } from '~/web/features/reports/components/tabs-config';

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
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.25 }}>
      <SectionHeading
        eyebrow="Market trends & signals"
        title="What is happening"
        accent="in the market?"
        subtitle={`Momentum is calculated from the number of relevant signals, how recent they are, source diversity, and matches with Google Trends (${research.regionCode}).`}
      />

      <Box
        sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.25fr) minmax(0, 0.75fr)' }, gap: 2 }}
      >
        <Card
          sx={{
            p: 2.5,
            display: 'flex',
            alignItems: 'center',
            gap: { xs: 2, sm: 2.5 },
            flexDirection: { xs: 'column', sm: 'row' },
          }}
        >
          <Box sx={{ p: 1.25, borderRadius: '50%', bgcolor: '#11567f', flex: 'none', display: 'grid', placeItems: 'center' }}>
            <ScoreRing value={trend.score} size={122} stroke={10} variant="dark" label="trend score" />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', mb: 1 }}>
              <Chip
                size="small"
                color={stageColor as any}
                icon={<TrendingUpRoundedIcon sx={{ fontSize: 14 }} />}
                label={`Stage: ${trend.stage}`}
              />
              <Chip size="small" variant="outlined" label={`Confidence: ${report.confidence}`} />
            </Stack>
            <Typography
              sx={{
                fontFamily: "'Figtree Variable', Figtree, sans-serif",
                fontSize: { xs: '1.15rem', sm: '1.3rem' },
                lineHeight: 1.42,
              }}
            >
              {trend.verdict || 'Trend analysis is not available.'}
            </Typography>
          </Box>
        </Card>

        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1 }}>
          {[
            { value: formatNumber(trend.momentum.signalCount), label: 'relevant signals' },
            { value: formatNumber(trend.momentum.recent30dCount), label: 'published in last 30 days' },
            { value: formatNumber(trend.momentum.sourceCount), label: 'distinct sources' },
            { value: formatNumber(trend.momentum.matchedTrendCount), label: 'Google Trends matches' },
          ].map((stat) => (
            <Card key={stat.label} sx={{ p: 1.5 }}>
              <Typography
                sx={{
                  fontFamily: "'Figtree Variable', Figtree, sans-serif",
                  fontSize: '1.55rem',
                  fontWeight: 800,
                  lineHeight: 1.1,
                }}
              >
                {stat.value}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {stat.label}
              </Typography>
            </Card>
          ))}
        </Box>
      </Box>

      {research.queryTerms.length > 0 ? (
        <Stack direction="row" spacing={0.75} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 750 }}>
            Research queries:
          </Typography>
          {research.queryTerms.map((query) => (
            <Chip
              key={query}
              size="small"
              icon={<SearchRoundedIcon sx={{ fontSize: 13 }} />}
              label={query}
              variant="outlined"
              sx={{ bgcolor: '#ffffff' }}
            />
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
        <Card sx={{ p: 2.5 }}>
          <Typography variant="h6">Trend drivers</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Evidence behind the assessment — each item cites a signal or location observation.
          </Typography>
          {trend.drivers.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No trend drivers identified.
            </Typography>
          ) : (
            <Stack spacing={1.5}>
              {trend.drivers.map((driver, index) => (
                <Stack
                  key={index}
                  direction="row"
                  spacing={1.5}
                  sx={{
                    alignItems: 'flex-start',
                    pb: index < trend.drivers.length - 1 ? 1.5 : 0,
                    borderBottom: index < trend.drivers.length - 1 ? '1px dashed' : 'none',
                    borderColor: 'divider',
                  }}
                >
                  <Typography
                    sx={{
                      fontFamily: "'Figtree Variable', Figtree, sans-serif",
                      fontSize: '1.2rem',
                      fontWeight: 800,
                      color: 'secondary.main',
                      lineHeight: 1.1,
                      width: 26,
                      flex: 'none',
                    }}
                  >
                    {String(index + 1).padStart(2, '0')}
                  </Typography>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 750, lineHeight: 1.4 }}>
                      {driver.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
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
                              color="primary"
                              label={`${signal.sourceName} · ${signal.id}`}
                              component="a"
                              href={signal.url || undefined}
                              target="_blank"
                              rel="noopener noreferrer"
                              clickable={Boolean(signal.url)}
                              icon={<OpenInNewRoundedIcon sx={{ fontSize: 12 }} />}
                              sx={{ height: 22, fontSize: '0.68rem' }}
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
                </Stack>
              ))}
            </Stack>
          )}
        </Card>

        <Stack spacing={2}>
          <Card sx={{ p: 2.5 }}>
            <Typography variant="h6">Opportunities for you</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
              Angles you can act on immediately.
            </Typography>
            <Stack spacing={1}>
              {trend.opportunities.map((opportunity, index) => (
                <Stack key={index} direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                  <CheckCircleRoundedIcon sx={{ fontSize: 17, color: 'success.main', mt: 0.2 }} />
                  <Typography variant="body2">{opportunity}</Typography>
                </Stack>
              ))}
            </Stack>
          </Card>
          <Card sx={{ p: 2.5 }}>
            <Typography variant="h6">Risks to anticipate</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
              Not to scare you — so your plan has a buffer.
            </Typography>
            <Stack spacing={1.25}>
              {trend.risks.map((risk, index) => (
                <Box
                  key={index}
                  sx={{ p: 1.5, borderRadius: 3, border: '1px solid', borderColor: 'divider', bgcolor: '#ffffff' }}
                >
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 0.5 }}>
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                      <ShieldOutlinedIcon sx={{ fontSize: 17, color: 'secondary.dark' }} />
                      <Typography variant="body2" sx={{ fontWeight: 750 }}>
                        {risk.title}
                      </Typography>
                    </Stack>
                    <Chip
                      size="small"
                      color={SEVERITY_COLOR[risk.severity]}
                      label={SEVERITY_LABEL[risk.severity]}
                      sx={{ height: 21, fontSize: '0.66rem' }}
                    />
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    {risk.detail}
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 0.6, pt: 0.6, borderTop: '1px dashed', borderColor: 'divider' }}>
                    <strong>Mitigation:</strong> {risk.mitigation}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Card>
        </Stack>
      </Box>

      <Card sx={{ p: 2.5 }}>
        <Stack
          direction="row"
          useFlexGap
          sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5, flexWrap: 'wrap', mb: 1.5 }}
        >
          <Box>
            <Typography variant="h6">Google Trends ({research.regionCode})</Typography>
            <Typography variant="body2" color="text.secondary">
              From the daily Google Trends RSS (geo={research.regionCode}). Topics matching this idea are marked green.
            </Typography>
          </Box>
          <Chip
            size="small"
            color={research.trendsStatus === 'ok' ? 'success' : 'warning'}
            label={research.trendsStatus === 'ok' ? 'Google Trends OK' : 'Google Trends failed'}
            variant="outlined"
          />
        </Stack>

        {matchedTrends.length > 0 ? (
          <Box sx={{ mb: 1.5 }}>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', mb: 0.75 }}
            >
              Matches with your idea
            </Typography>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
              {matchedTrends.map((keyword) => (
                <Chip
                  key={keyword.keyword}
                  size="small"
                  color="primary"
                  icon={<TrendingUpRoundedIcon sx={{ fontSize: 14 }} />}
                  label={`${keyword.keyword}${keyword.approxTraffic ? ` · ${keyword.approxTraffic}` : ''}`}
                />
              ))}
            </Stack>
          </Box>
        ) : (
          <Alert severity="info" sx={{ mb: 1.5 }}>
            No trending Google topic matched this idea today. That is normal for a local niche — news signals and location
            observations remain the primary evidence.
          </Alert>
        )}

        {generalTrends.length > 0 ? (
          <Box sx={{ mb: 1.5 }}>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', mb: 0.75 }}
            >
              General trends in {research.regionCode} right now (context)
            </Typography>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
              {generalTrends.slice(0, 12).map((trendKeyword) => (
                <Chip
                  key={trendKeyword.keyword}
                  size="small"
                  variant="outlined"
                  label={`${trendKeyword.keyword}${trendKeyword.approxTraffic ? ` · ${trendKeyword.approxTraffic}` : ''}`}
                  sx={{ color: 'text.secondary' }}
                />
              ))}
            </Stack>
          </Box>
        ) : null}

        {research.topKeywords.length > 0 ? (
          <Box>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', mb: 0.75 }}
            >
              Keywords appearing most often in signals
            </Typography>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
              {research.topKeywords.map((keyword) => (
                <Chip
                  key={keyword.word}
                  size="small"
                  label={`${keyword.word} ×${keyword.count}`}
                  sx={{ bgcolor: '#ecf1f5', color: 'text.secondary' }}
                />
              ))}
            </Stack>
          </Box>
        ) : null}
      </Card>

      <Card sx={{ p: 2.5 }}>
        <Stack
          direction="row"
          useFlexGap
          sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5, flexWrap: 'wrap', mb: 1.5 }}
        >
          <Box>
            <Typography variant="h6">Top research signals</Typography>
            <Typography variant="body2" color="text.secondary">
              {research.signals.length > 0
                ? `Showing ${Math.min(6, research.signals.length)} of ${research.signals.length} signals. Click a headline to open the original source.`
                : 'No matching news signals were found during research.'}
            </Typography>
          </Box>
          <Button size="small" variant="outlined" endIcon={<ArrowForwardRoundedIcon />} onClick={() => onNavigate('sources')}>
            All signals & sources
          </Button>
        </Stack>
        {research.signals.length === 0 ? (
          <Alert severity="warning">
            News research found no sufficiently relevant articles. The trend analysis relies on location observations and
            business-model benchmarks — treat the trend score as an early indication. You can add manual signals (links/text) and
            analyze again. {research.notes[0] ?? ''}
          </Alert>
        ) : (
          <>
            <SignalList signals={research.signals} limit={6} />
            {research.signals.length > 6 ? (
              <Button size="small" onClick={() => onNavigate('sources')} endIcon={<ArrowForwardRoundedIcon />} sx={{ mt: 1 }}>
                View {research.signals.length - 6} more signals
              </Button>
            ) : null}
          </>
        )}
        {research.signals.length > 0 && research.signals[0]?.publishedAt ? (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
            Latest signal: {truncate(research.signals[0].title, 100)}
          </Typography>
        ) : null}
      </Card>
    </Box>
  );
}
