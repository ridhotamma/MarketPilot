import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import { Box, Button, Card, Typography } from '@mui/material';
import type { AnalysisReport, EconomicsResult } from '~/shared/types';
import { formatAmount, formatPercent } from '~/shared/format';

interface ScoreHeroProps {
  report: AnalysisReport;
  result: EconomicsResult;
  isEdited: boolean;
  onReset: () => void;
}

/** Quiet summary strip: score, short narrative, and four key metrics. */
export function ScoreHero({ report, result, isEdited, onReset }: ScoreHeroProps) {
  const topArea = report.location.top[0];
  const metrics = [
    { label: 'Selling price', value: formatAmount(result.sellingPrice) },
    { label: 'Direct cost / unit', value: formatAmount(result.directCostPerUnit) },
    { label: 'Gross margin', value: formatPercent(result.grossMarginPct) },
    { label: 'Top area', value: topArea?.name ?? '—' },
  ];

  return (
    <Card sx={{ p: { xs: 2.25, sm: 2.75 } }}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'auto minmax(0, 1fr) auto' },
          gap: { xs: 2, md: 3 },
          alignItems: 'center',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              Opportunity score
            </Typography>
            <Typography sx={{ fontSize: '2.25rem', fontWeight: 650, lineHeight: 1.05, letterSpacing: '-0.04em' }}>
              {report.scores.overall}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {report.scores.label}
            </Typography>
          </Box>
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: '72ch' }}>
          {report.executiveSummary}
        </Typography>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(100px, auto))',
            columnGap: 2.5,
            rowGap: 1.25,
            pl: { md: 2.5 },
            borderLeft: { md: '1px solid' },
            borderColor: 'divider',
          }}
        >
          {metrics.map((metric) => (
            <Box key={metric.label} sx={{ minWidth: 0 }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                {metric.label}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 500, overflowWrap: 'anywhere' }}>
                {metric.value}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>

      {isEdited ? (
        <Button
          variant="text"
          size="small"
          startIcon={<RefreshRoundedIcon sx={{ fontSize: 15 }} />}
          onClick={onReset}
          sx={{ mt: 1.25, ml: -0.75, color: 'text.secondary' }}
        >
          Edited · reset to report recommendation
        </Button>
      ) : null}
    </Card>
  );
}
