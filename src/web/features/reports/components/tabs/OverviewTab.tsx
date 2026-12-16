import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import { Alert, Box, Button, ButtonBase, Card, CardActionArea, LinearProgress, Stack, Typography } from '@mui/material';
import type { AnalysisReport, EconomicsResult } from '~/shared/types';
import { CHANNEL_LABELS } from '~/shared/types';
import { formatAmount, formatNumber, formatPercent } from '~/shared/format';
import { BulletList } from '~/web/components/ui/BulletList';
import { SectionHeading } from '~/web/components/ui/SectionHeading';
import type { ReportTab } from '~/web/features/reports/components/tabs-config';
import { Strong } from '~/web/components/ui/Strong';

interface OverviewTabProps {
  report: AnalysisReport;
  live: { result: EconomicsResult; isEdited: boolean; onReset: () => void };
  onNavigate: (tab: ReportTab) => void;
}

export function OverviewTab({ report, live, onNavigate }: OverviewTabProps) {
  const { result } = live;
  const baseScenario = result.scenarios.find((scenario) => scenario.key === 'base') ?? result.scenarios[1];
  const weekOne = report.validation.thirtyDayPlan.find((week) => week.week === 1) ?? report.validation.thirtyDayPlan[0];
  const scoreRows: { label: string; value: number; weight: string; note: string; tab: ReportTab }[] = [
    { label: 'Trend & signals', value: report.scores.trend, weight: '40%', note: report.trend.stage, tab: 'trends' },
    {
      label: 'Location fit',
      value: report.scores.location,
      weight: '35%',
      note: report.location.top[0]?.name ?? '—',
      tab: 'locations',
    },
    {
      label: 'Gross margin',
      value: report.scores.margin,
      weight: '25%',
      note: formatPercent(result.grossMarginPct),
      tab: 'pricing',
    },
  ];
  const keyNumbers = [
    { label: 'Suggested selling price', value: formatAmount(result.sellingPrice) },
    { label: 'Direct cost / unit', value: formatAmount(result.directCostPerUnit) },
    {
      label: 'Gross profit / unit',
      value: formatAmount(result.grossProfitPerUnit),
      sub: formatPercent(result.grossMarginPct),
    },
    {
      label: 'Break-even point',
      value: result.breakEvenUnitsPerDay !== null ? `${Math.ceil(result.breakEvenUnitsPerDay)} units/day` : 'Not reachable yet',
      sub:
        result.breakEvenUnitsPerMonth !== null
          ? `${formatNumber(Math.ceil(result.breakEvenUnitsPerMonth))} units/month`
          : undefined,
    },
    {
      label: 'Monthly net profit (realistic)',
      value: baseScenario ? formatAmount(baseScenario.profitMonthly) : '—',
      sub: baseScenario ? `${baseScenario.unitsPerDay} units/day` : undefined,
      negative: (baseScenario?.profitMonthly ?? 0) < 0,
    },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <SectionHeading
        title="Opportunity"
        accent="at a glance."
        subtitle="Trends 40% · Location 35% · Gross margin 25%. Each component is traceable in its tab."
        action={
          live.isEdited ? (
            <Button variant="text" startIcon={<RefreshRoundedIcon sx={{ fontSize: 15 }} />} onClick={live.onReset}>
              Reset calculator
            </Button>
          ) : undefined
        }
      />

      {report.warnings.length > 0 ? (
        <Alert severity="warning">
          <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.25 }}>
            Calculation notes
          </Typography>
          <BulletList items={report.warnings.slice(0, 5)} />
        </Alert>
      ) : null}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.12fr) minmax(0, 0.88fr)' },
          gap: 2,
          alignItems: 'start',
        }}
      >
        <Card sx={{ p: 2.25 }}>
          <Typography variant="h6">Score breakdown</Typography>
          <Stack spacing={0.5} sx={{ mt: 1 }}>
            {scoreRows.map((row) => (
              <ButtonBase
                key={row.label}
                onClick={() => onNavigate(row.tab)}
                sx={{
                  width: '100%',
                  textAlign: 'left',
                  display: 'block',
                  p: 1.25,
                  borderRadius: 2,
                  '&:hover': { bgcolor: 'background.default' },
                }}
              >
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 0.6 }}>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {row.label}{' '}
                    <Typography component="span" variant="caption" color="text.secondary">
                      · weight {row.weight}
                    </Typography>
                  </Typography>
                  <Typography sx={{ fontWeight: 600, fontSize: '1rem' }}>{Math.round(row.value)}</Typography>
                </Stack>
                <LinearProgress variant="determinate" value={Math.max(0, Math.min(100, row.value))} />
                <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 0.5 }}>
                  <Typography variant="caption" color="text.secondary">
                    {row.note}
                  </Typography>
                  <Typography variant="caption" color="primary.main">
                    Open
                  </Typography>
                </Stack>
              </ButtonBase>
            ))}
          </Stack>
        </Card>

        <Card sx={{ p: 2.25, display: 'flex', flexDirection: 'column' }}>
          <Typography variant="h6">Key numbers</Typography>
          <Stack sx={{ flex: 1, mt: 0.75, mb: 1 }}>
            {keyNumbers.map((item, index) => (
              <Stack
                key={item.label}
                direction="row"
                sx={{
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: 2,
                  py: 0.85,
                  borderBottom: index < keyNumbers.length - 1 ? '1px solid' : 'none',
                  borderColor: 'divider',
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  {item.label}
                </Typography>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: item.negative ? 'error.main' : 'text.primary' }}>
                    {item.value}
                  </Typography>
                  {item.sub ? (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      {item.sub}
                    </Typography>
                  ) : null}
                </Box>
              </Stack>
            ))}
          </Stack>
          <Button
            variant="outlined"
            endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 15 }} />}
            onClick={() => onNavigate('pricing')}
          >
            Open cost & pricing
          </Button>
        </Card>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
        {[
          {
            tab: 'trends' as ReportTab,
            kicker: `Trend score ${report.trend.score}/100`,
            title: report.trend.stage,
            text: report.trend.verdict,
            action: 'Open trends',
          },
          {
            tab: 'pricing' as ReportTab,
            kicker: 'Price & margin',
            title: formatAmount(result.sellingPrice),
            text: `Gross margin ${formatPercent(result.grossMarginPct)} · net profit ${formatAmount(result.netProfitPerUnit)}/unit before fixed costs.`,
            action: 'Open pricing & costs',
          },
          {
            tab: 'locations' as ReportTab,
            kicker: 'Priority area',
            title: report.location.top[0]?.name ?? '—',
            text: `Score ${report.location.top[0]?.score ?? 0}/100 · then ${report.location.top
              .slice(1)
              .map((row) => `${row.name} (${row.score})`)
              .join(', ')}.`,
            action: 'Open locations',
          },
        ].map((card) => (
          <Card key={card.tab} sx={{ minWidth: 0 }}>
            <CardActionArea
              onClick={() => onNavigate(card.tab)}
              sx={{ p: 2.25, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
            >
              <Typography variant="caption" color="text.secondary">
                {card.kicker}
              </Typography>
              <Typography variant="h6" sx={{ mt: 0.4, fontSize: '1rem' }}>
                {card.title}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, flex: 1 }}>
                {card.text}
              </Typography>
              <Typography variant="body2" color="primary.main" sx={{ mt: 1.25, fontWeight: 500 }}>
                {card.action}
              </Typography>
            </CardActionArea>
          </Card>
        ))}
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
        <Card sx={{ p: 2.25 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5, mb: 1 }}>
            <Box>
              <Typography variant="h6">Start here — week one</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                {weekOne?.focus ?? 'Validate the offer, price, and demand.'}
              </Typography>
            </Box>
            <Button variant="text" onClick={() => onNavigate('action')}>
              Full plan
            </Button>
          </Stack>
          {weekOne ? (
            <>
              <BulletList items={weekOne.tasks} />
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
                <Strong>Deliverable:</Strong> {weekOne.deliverable}
              </Typography>
            </>
          ) : null}
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            Channels: {report.brief.channels.map((channel) => CHANNEL_LABELS[channel]).join(' · ')}
          </Typography>
        </Card>

        <Card sx={{ p: 2.25 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5, mb: 1 }}>
            <Box>
              <Typography variant="h6">Data quality & limits</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                Confidence: <Strong>{report.confidence}</Strong> · {report.research.signals.length} signals ·{' '}
                {report.research.momentum.sourceCount} sources
              </Typography>
            </Box>
            <Button variant="text" onClick={() => onNavigate('sources')}>
              Sources
            </Button>
          </Stack>
          <BulletList items={report.dataGaps.slice(0, 5)} />
        </Card>
      </Box>
    </Box>
  );
}
