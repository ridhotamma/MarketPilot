import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import { Box, Card, Chip, Typography } from '@mui/material';
import type { AnalysisReport, CogsResult } from '~/shared/types';
import { formatCurrency, formatPercent } from '~/shared/format';
import { displayFont } from '~/web/app/theme';
import { ScoreRing } from '~/web/components/ui/ScoreRing';

interface ScoreHeroProps {
  report: AnalysisReport;
  result: CogsResult;
  isEdited: boolean;
  onReset: () => void;
}

/** Compact dashboard summary card for the opportunity score and live economics. */
export function ScoreHero({ report, result, isEdited, onReset }: ScoreHeroProps) {
  const baseScenario = result.scenarios.find((scenario) => scenario.key === 'base') ?? result.scenarios[1];
  const topDistrict = report.location.top[0];
  const metrics = [
    { label: 'Selling price', value: formatCurrency(result.sellingPrice) },
    { label: 'COGS / portion', value: formatCurrency(result.directCostPerPortion) },
    { label: 'Gross margin', value: formatPercent(result.grossMarginPct) },
    {
      label: 'Net profit / month',
      value: baseScenario ? formatCurrency(baseScenario.profitMonthly, { compact: true }) : '—',
      negative: (baseScenario?.profitMonthly ?? 0) < 0,
    },
    { label: 'Top district', value: topDistrict ? `${topDistrict.name} · ${topDistrict.score}` : '—' },
  ];

  return (
    <Card sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 3 }}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'auto minmax(0, 1fr) minmax(230px, 290px)' },
          gap: { xs: 2, md: 3 },
          alignItems: 'center',
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: { xs: 'row', md: 'column' }, alignItems: 'center', gap: 1.25, minWidth: 0 }}>
          <ScoreRing value={report.scores.overall} size={104} stroke={10} variant="light" label="score" />
          <Box sx={{ textAlign: { xs: 'left', md: 'center' }, minWidth: 0 }}>
            <Typography
              sx={{ fontFamily: displayFont, fontWeight: 800, fontSize: '0.82rem', color: 'primary.main', lineHeight: 1.25 }}
            >
              {report.scores.label}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }}>
              Opportunity score
            </Typography>
          </Box>
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <Typography variant="overline" color="text.secondary" sx={{ display: 'block', mb: 0.4, fontSize: '0.6rem' }}>
            Summary
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.82rem', lineHeight: 1.55 }}>
            {report.executiveSummary}
          </Typography>
          {isEdited ? (
            <Chip
              size="small"
              icon={<RefreshRoundedIcon sx={{ fontSize: 13 }} />}
              label="Edited · reset"
              onClick={onReset}
              sx={{ mt: 1 }}
            />
          ) : null}
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'minmax(0, 1fr)' },
            gap: { xs: 1.25, md: 0.75 },
            pl: { md: 2.5 },
            borderLeft: { md: '1px solid' },
            borderColor: 'divider',
            pt: { xs: 1.5, md: 0 },
            borderTop: { xs: '1px solid', md: 'none' },
            minWidth: 0,
          }}
        >
          {metrics.map((metric) => (
            <Box key={metric.label} sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.62rem', lineHeight: 1.25 }}>
                {metric.label}
              </Typography>
              <Typography
                sx={{
                  fontFamily: displayFont,
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  color: metric.negative ? 'error.main' : 'text.primary',
                  overflowWrap: 'anywhere',
                }}
              >
                {metric.value}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
    </Card>
  );
}
