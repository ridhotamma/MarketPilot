import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import { Alert, Box, Button, Card, Chip, LinearProgress, Stack, Typography } from '@mui/material';
import type { AnalysisReport, CogsInput, CogsResult } from '~/shared/types';
import { CHANNEL_LABELS } from '~/shared/types';
import { formatCurrency, formatNumber, formatPercent } from '~/shared/format';
import { SectionHeading } from '~/web/components/ui/SectionHeading';
import type { ReportTab } from '~/web/features/reports/components/tabs-config';

interface OverviewTabProps {
  report: AnalysisReport;
  live: { input: CogsInput; result: CogsResult; isEdited: boolean; onReset: () => void };
  onNavigate: (tab: ReportTab) => void;
}

export function OverviewTab({ report, live, onNavigate }: OverviewTabProps) {
  const { result } = live;
  const baseScenario = result.scenarios.find((scenario) => scenario.key === 'base') ?? result.scenarios[1];
  const weekOne = report.validation.thirtyDayPlan.find((week) => week.week === 1) ?? report.validation.thirtyDayPlan[0];
  const scoreRows: { label: string; value: number; weight: string; note: string; tone: string; tab: ReportTab }[] = [
    {
      label: 'Trend & signals',
      value: report.scores.trend,
      weight: '40%',
      note: report.trend.stage,
      tone: '#249edc',
      tab: 'trends',
    },
    {
      label: 'Best location',
      value: report.scores.location,
      weight: '35%',
      note: report.location.top[0]?.name ?? '—',
      tone: '#249edc',
      tab: 'locations',
    },
    {
      label: 'Gross margin',
      value: report.scores.margin,
      weight: '25%',
      note: formatPercent(result.grossMarginPct),
      tone: '#249edc',
      tab: 'pricing',
    },
  ];
  const keyNumbers = [
    { label: 'Suggested selling price', value: formatCurrency(result.sellingPrice) },
    { label: 'Direct COGS / portion', value: formatCurrency(result.directCostPerPortion) },
    {
      label: 'Gross profit / portion',
      value: formatCurrency(result.grossProfitPerPortion),
      sub: formatPercent(result.grossMarginPct),
    },
    {
      label: 'Net profit / portion (after fees)',
      value: formatCurrency(result.netProfitPerPortion),
      sub: formatPercent(result.netMarginPct),
    },
    {
      label: 'Break-even point',
      value:
        result.breakEvenUnitsPerDay !== null ? `${Math.ceil(result.breakEvenUnitsPerDay)} portions/day` : 'Not reachable yet',
      sub:
        result.breakEvenUnitsPerMonth !== null
          ? `${formatNumber(Math.ceil(result.breakEvenUnitsPerMonth))} portions/month`
          : undefined,
    },
    {
      label: 'Monthly net profit (realistic)',
      value: baseScenario ? formatCurrency(baseScenario.profitMonthly) : '—',
      sub: baseScenario ? `${baseScenario.unitsPerDay} portions/day` : undefined,
      negative: (baseScenario?.profitMonthly ?? 0) < 0,
    },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.25 }}>
      <SectionHeading
        eyebrow="Report overview"
        title="Opportunity"
        accent="at a glance."
        subtitle="The opportunity score combines trend momentum (40%), the best location score (35%), and gross margin (25%). Every component is traceable in its tab."
        action={
          live.isEdited ? (
            <Button size="small" startIcon={<RefreshRoundedIcon />} onClick={live.onReset}>
              Reset calculator
            </Button>
          ) : undefined
        }
      />

      {report.warnings.length > 0 ? (
        <Alert severity="warning">
          <Typography variant="body2" sx={{ fontWeight: 750 }}>
            Calculation notes
          </Typography>
          <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2.25 }}>
            {report.warnings.slice(0, 5).map((warning, index) => (
              <li key={index}>
                <Typography variant="body2">{warning}</Typography>
              </li>
            ))}
          </Box>
        </Alert>
      ) : null}

      <Box
        sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.12fr) minmax(0, 0.88fr)' }, gap: 2 }}
      >
        <Card sx={{ p: 2.5 }}>
          <Stack
            direction="row"
            useFlexGap
            sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5, flexWrap: 'wrap', mb: 1.5 }}
          >
            <Box>
              <Typography variant="h6">Opportunity score breakdown</Typography>
              <Typography variant="body2" color="text.secondary">
                Scores from 0–100 — higher means more attractive to test first.
              </Typography>
            </Box>
            <Chip
              size="small"
              color={report.scores.overall >= 65 ? 'success' : report.scores.overall >= 55 ? 'warning' : 'default'}
              label={`${report.scores.overall}/100 · ${report.scores.label}`}
            />
          </Stack>
          <Stack spacing={0.75}>
            {scoreRows.map((row) => (
              <Box
                key={row.label}
                component="button"
                type="button"
                onClick={() => onNavigate(row.tab)}
                sx={{
                  width: '100%',
                  textAlign: 'left',
                  p: 1.4,
                  border: '1px solid transparent',
                  borderRadius: 3,
                  bgcolor: 'transparent',
                  cursor: 'pointer',
                  transition: 'all 140ms ease',
                  '&:hover': { bgcolor: '#f6f9fa', borderColor: 'divider' },
                }}
              >
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 0.6 }}>
                  <Typography variant="body2" sx={{ fontWeight: 750 }}>
                    {row.label}{' '}
                    <Typography component="span" variant="caption" color="text.secondary">
                      weight {row.weight}
                    </Typography>
                  </Typography>
                  <Typography
                    sx={{
                      fontFamily: "'Figtree Variable', Figtree, sans-serif",
                      fontSize: '1.4rem',
                      fontWeight: 800,
                      color: 'primary.main',
                    }}
                  >
                    {Math.round(row.value)}
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={Math.max(0, Math.min(100, row.value))}
                  sx={{
                    height: 7,
                    borderRadius: 99,
                    bgcolor: 'rgba(36,158,220,0.12)',
                    '& .MuiLinearProgress-bar': { borderRadius: 99, bgcolor: row.tone },
                  }}
                />
                <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 0.6 }}>
                  <Typography variant="caption" color="text.secondary">
                    {row.note}
                  </Typography>
                  <Typography variant="caption" color="secondary.dark" sx={{ fontWeight: 750 }}>
                    Open →
                  </Typography>
                </Stack>
              </Box>
            ))}
          </Stack>
          <Box sx={{ mt: 1.25, p: 1.25, borderRadius: 3, border: '1px dashed', borderColor: 'divider', bgcolor: '#f6f9fa' }}>
            <Typography variant="caption" color="text.secondary">
              <strong>Formula:</strong> 0.40 × trend ({report.scores.trend}) + 0.35 × location (
              {report.scores.location.toFixed(1)}) + 0.25 × margin ({report.scores.margin}) ={' '}
              <strong>{report.scores.overall}</strong>.
            </Typography>
          </Box>
        </Card>

        <Card sx={{ p: 2.5, display: 'flex', flexDirection: 'column' }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5, mb: 1 }}>
            <Box>
              <Typography variant="h6">Key numbers</Typography>
              <Typography variant="body2" color="text.secondary">
                Update live when you edit the COGS calculator.
              </Typography>
            </Box>
            <Chip
              size="small"
              color={live.isEdited ? 'warning' : 'success'}
              label={live.isEdited ? 'Edited' : 'Recommendation'}
            />
          </Stack>
          <Stack sx={{ flex: 1, mb: 1.5 }}>
            {keyNumbers.map((item, index) => (
              <Stack
                key={item.label}
                direction="row"
                sx={{
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: 2,
                  py: 0.9,
                  borderBottom: index < keyNumbers.length - 1 ? '1px dashed' : 'none',
                  borderColor: 'divider',
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  {item.label}
                </Typography>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography
                    sx={{
                      fontFamily: "'Figtree Variable', Figtree, sans-serif",
                      fontSize: '1.15rem',
                      fontWeight: 800,
                      color: item.negative ? 'error.main' : 'text.primary',
                      lineHeight: 1.2,
                    }}
                  >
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
          <Button variant="outlined" startIcon={<LightbulbOutlinedIcon />} onClick={() => onNavigate('pricing')}>
            Open COGS & pricing calculator
          </Button>
        </Card>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
        {[
          {
            tab: 'trends' as ReportTab,
            kicker: `Trend · score ${report.trend.score}/100`,
            title: report.trend.stage,
            text: report.trend.verdict,
            action: 'Open trends & signals',
          },
          {
            tab: 'pricing' as ReportTab,
            kicker: 'Price & margin',
            title: formatCurrency(result.sellingPrice),
            text: `Gross margin ${formatPercent(result.grossMarginPct)} · net profit ${formatCurrency(result.netProfitPerPortion)}/portion before fixed costs.`,
            action: 'Open pricing & COGS',
          },
          {
            tab: 'locations' as ReportTab,
            kicker: 'Priority location',
            title: report.location.top[0]?.name ?? '—',
            text: `Score ${report.location.top[0]?.score ?? 0}/100 · then ${report.location.top
              .slice(1)
              .map((row) => `${row.name} (${row.score})`)
              .join(', ')}. Focus: ${report.location.focusLabel}.`,
            action: 'Open locations',
          },
        ].map((card) => (
          <Card
            key={card.tab}
            component="button"
            type="button"
            onClick={() => onNavigate(card.tab)}
            sx={{
              p: 2.25,
              textAlign: 'left',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: 0.75,
              '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 20px 44px -30px rgba(4,33,48,0.16)' },
              transition: 'all 160ms ease',
            }}
          >
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase' }}
            >
              {card.kicker}
            </Typography>
            <Typography variant="h4" sx={{ fontSize: '1.45rem' }}>
              {card.title}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
              {card.text}
            </Typography>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color: 'primary.main', mt: 0.5 }}>
              <Typography variant="body2" sx={{ fontWeight: 750 }}>
                {card.action}
              </Typography>
              <ArrowForwardRoundedIcon sx={{ fontSize: 15 }} />
            </Stack>
          </Card>
        ))}
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
        <Card sx={{ p: 2.5 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5, mb: 1.25 }}>
            <Box>
              <Typography variant="h6">Start here — week one</Typography>
              <Typography variant="body2" color="text.secondary">
                {weekOne?.focus ?? 'Validate taste, price, and demand.'}
              </Typography>
            </Box>
            <Button size="small" endIcon={<ArrowForwardRoundedIcon />} onClick={() => onNavigate('action')}>
              Full plan
            </Button>
          </Stack>
          {weekOne ? (
            <>
              <Stack spacing={0.9}>
                {weekOne.tasks.map((task, index) => (
                  <Stack key={index} direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                    <CheckCircleRoundedIcon sx={{ fontSize: 17, color: 'success.main', mt: 0.2 }} />
                    <Typography variant="body2">{task}</Typography>
                  </Stack>
                ))}
              </Stack>
              <Box
                sx={{
                  mt: 1.5,
                  p: 1.25,
                  borderRadius: 3,
                  bgcolor: '#eef7fc',
                  border: '1px solid rgba(36,158,220,0.2)',
                  display: 'flex',
                  gap: 1,
                  alignItems: 'flex-start',
                }}
              >
                <FlagOutlinedIcon sx={{ fontSize: 16, color: 'primary.main', mt: 0.2 }} />
                <Typography variant="body2" color="primary.dark">
                  <strong>Week-one deliverable:</strong> {weekOne.deliverable}
                </Typography>
              </Box>
            </>
          ) : null}
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
            Channels: {report.brief.channels.map((channel) => CHANNEL_LABELS[channel]).join(' · ')}
          </Typography>
        </Card>

        <Card sx={{ p: 2.5 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5, mb: 1.25 }}>
            <Box>
              <Typography variant="h6">Data quality & limits</Typography>
              <Typography variant="body2" color="text.secondary">
                Confidence: <strong>{report.confidence}</strong> · {report.research.signals.length} signals ·{' '}
                {report.research.momentum.sourceCount} sources
              </Typography>
            </Box>
            <Chip
              size="small"
              icon={report.ai.status === 'ai' ? undefined : <LightbulbOutlinedIcon sx={{ fontSize: 14 }} />}
              label={report.ai.status === 'ai' ? 'AI + calculator' : 'Local engine'}
              color={report.ai.status === 'ai' ? 'primary' : 'default'}
              variant="outlined"
            />
          </Stack>
          <Box component="ul" sx={{ m: 0, pl: 2.25, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            {report.dataGaps.slice(0, 5).map((gap, index) => (
              <li key={index}>
                <Typography variant="body2" color="text.secondary">
                  {gap}
                </Typography>
              </li>
            ))}
          </Box>
          <Button size="small" endIcon={<ArrowForwardRoundedIcon />} onClick={() => onNavigate('sources')} sx={{ mt: 1.25 }}>
            Sources & methodology
          </Button>
        </Card>
      </Box>
    </Box>
  );
}
