import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import {
  Box,
  Button,
  Chip,
  Paper,
} from '@mui/material';
import type { AnalysisReport, CogsResult } from '~/shared/types';
import { formatCurrency, formatPercent } from '~/shared/format';
import { ScoreRing } from '~/web/components/common/ScoreRing';
import { Stack, Typography } from '~/web/components/common/primitives';

interface ScoreHeroProps {
  report: AnalysisReport;
  result: CogsResult;
  isEdited: boolean;
  onReset: () => void;
}

export function ScoreHero({ report, result, isEdited, onReset }: ScoreHeroProps) {
  const baseScenario = result.scenarios.find((scenario) => scenario.key === 'base') ?? result.scenarios[1];
  const topDistrict = report.location.top[0];
  const metrics = [
    { label: 'Selling price', value: formatCurrency(result.sellingPrice) },
    { label: 'Direct COGS / portion', value: formatCurrency(result.directCostPerPortion) },
    { label: 'Gross margin', value: formatPercent(result.grossMarginPct) },
    { label: 'Net profit / month (realistic)', value: baseScenario ? formatCurrency(baseScenario.profitMonthly, { compact: true }) : '—', negative: (baseScenario?.profitMonthly ?? 0) < 0 },
    { label: 'Top district', value: topDistrict ? `${topDistrict.name} · ${topDistrict.score}/100` : '—' },
  ];

  return (
    <Paper
      className="print-full"
      sx={{
        position: 'relative',
        overflow: 'hidden',
        p: { xs: 2.5, md: 3.5 },
        borderRadius: 5,
        color: '#F8F3E6',
        border: 'none',
        background: 'radial-gradient(520px 300px at 96% 0%, rgba(233,169,58,0.28), transparent 62%), linear-gradient(135deg, #134535 0%, #0C2B21 72%)',
        boxShadow: '0 34px 70px -34px rgba(12,43,33,0.65)',
        '&::after': { content: '""', position: 'absolute', right: -80, bottom: -130, width: 300, height: 300, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 0 0 28px rgba(255,255,255,0.035), 0 0 0 58px rgba(255,255,255,0.025)', pointerEvents: 'none' },
      }}
    >
      <Box sx={{ position: 'relative', zIndex: 1, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'auto minmax(0, 1fr) minmax(220px, 270px)' }, gap: { xs: 2.5, md: 3.5 }, alignItems: 'center' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: { xs: 'flex-start', md: 'center' }, gap: 1 }}>
          <ScoreRing value={report.scores.overall} size={168} stroke={13} variant="dark" label="opportunity score" />
          <Typography variant="caption" fontWeight={750} sx={{ color: '#F5C35B', textAlign: 'center', maxWidth: 180 }}>{report.scores.label}</Typography>
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <Typography variant="overline" sx={{ color: '#F5C35B' }}>Executive summary</Typography>
          <Typography sx={{ fontFamily: "'Fraunces Variable', Georgia, serif", fontSize: { xs: '1.12rem', md: '1.3rem' }, lineHeight: 1.48, color: '#FCF8EE', mt: 0.6 }}>
            {report.executiveSummary}
          </Typography>
          {isEdited ? (
            <Chip
              size="small"
              icon={<RefreshRoundedIcon sx={{ fontSize: 14 }} />}
              label="Numbers follow your calculator edits · reset"
              onClick={onReset}
              sx={{ mt: 1.5, bgcolor: 'rgba(233,169,58,0.18)', color: '#F7D493', border: '1px solid rgba(233,169,58,0.4)', '& .MuiChip-icon': { color: '#F7D493' } }}
            />
          ) : null}
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', pl: { md: 2.5 }, borderLeft: { md: '1px solid rgba(255,255,255,0.16)' }, borderTop: { xs: '1px solid rgba(255,255,255,0.14)', md: 'none' }, pt: { xs: 2, md: 0 } }}>
          {metrics.map((metric, index) => (
            <Box key={metric.label} sx={{ py: 0.9, borderBottom: index < metrics.length - 1 ? '1px dashed rgba(255,255,255,0.14)' : 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1.5 }}>
              <Typography variant="caption" sx={{ color: 'rgba(248,243,230,0.65)', fontWeight: 650 }}>{metric.label}</Typography>
              <Typography sx={{ fontFamily: "'Fraunces Variable', Georgia, serif", fontSize: '1.08rem', fontWeight: 550, color: metric.negative ? '#FFB59F' : '#FFFDF7', textAlign: 'right', lineHeight: 1.25 }}>
                {metric.value}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
    </Paper>
  );
}
