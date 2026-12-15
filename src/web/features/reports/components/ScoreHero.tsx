import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import { Box, Chip, Stack, Typography } from '@mui/material';
import type { AnalysisReport, CogsResult } from '~/shared/types';
import { formatCurrency, formatPercent } from '~/shared/format';
import { ScoreRing } from '~/web/components/ui/ScoreRing';
import { displayFont, tokens } from '~/web/app/theme';

interface ScoreHeroProps {
  report: AnalysisReport;
  result: CogsResult;
  isEdited: boolean;
  onReset: () => void;
}

/** Blue spotlight panel summarising the opportunity score and live economics. */
export function ScoreHero({ report, result, isEdited, onReset }: ScoreHeroProps) {
  const baseScenario = result.scenarios.find((scenario) => scenario.key === 'base') ?? result.scenarios[1];
  const topDistrict = report.location.top[0];
  const metrics = [
    { label: 'Selling price', value: formatCurrency(result.sellingPrice) },
    { label: 'Direct COGS / portion', value: formatCurrency(result.directCostPerPortion) },
    { label: 'Gross margin', value: formatPercent(result.grossMarginPct) },
    {
      label: 'Net profit / month (realistic)',
      value: baseScenario ? formatCurrency(baseScenario.profitMonthly, { compact: true }) : '—',
      negative: (baseScenario?.profitMonthly ?? 0) < 0,
    },
    { label: 'Top district', value: topDistrict ? `${topDistrict.name} · ${topDistrict.score}/100` : '—' },
  ];

  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        p: { xs: 3, md: 4.5 },
        borderRadius: 4,
        color: '#fff',
        background: `radial-gradient(520px 260px at 96% 0%, rgba(255,255,255,0.18), transparent 65%), linear-gradient(135deg, ${tokens.primary} 0%, ${tokens.primaryDeep} 100%)`,
        boxShadow: 'rgba(17,86,127,0.22) 0 18px 44px',
        '&::after': {
          content: '""',
          position: 'absolute',
          right: -90,
          bottom: -150,
          width: 320,
          height: 320,
          borderRadius: '50%',
          border: '1px solid rgba(255,255,255,0.16)',
          boxShadow: '0 0 0 30px rgba(255,255,255,0.06), 0 0 0 62px rgba(255,255,255,0.04)',
          pointerEvents: 'none',
        },
      }}
    >
      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'auto minmax(0, 1fr) minmax(220px, 270px)' },
          gap: { xs: 3, md: 4 },
          alignItems: 'center',
        }}
      >
        <Stack spacing={1} sx={{ alignItems: { xs: 'flex-start', md: 'center' } }}>
          <ScoreRing value={report.scores.overall} size={168} stroke={13} variant="dark" label="opportunity score" />
          <Typography variant="overline" sx={{ color: '#fff', textAlign: 'center', maxWidth: 190 }}>
            {report.scores.label}
          </Typography>
        </Stack>

        <Box sx={{ minWidth: 0 }}>
          <Typography variant="overline" sx={{ color: 'rgba(255,255,255,0.82)' }}>
            Executive summary
          </Typography>
          <Typography
            sx={{
              fontFamily: displayFont,
              fontWeight: 700,
              fontSize: { xs: '1.05rem', md: '1.22rem' },
              lineHeight: 1.5,
              color: '#fff',
              mt: 0.75,
            }}
          >
            {report.executiveSummary}
          </Typography>
          {isEdited ? (
            <Chip
              size="small"
              icon={<RefreshRoundedIcon sx={{ fontSize: 14 }} />}
              label="Numbers follow your calculator edits · reset"
              onClick={onReset}
              sx={{
                mt: 1.75,
                bgcolor: '#fff',
                color: tokens.primaryDeep,
                '& .MuiChip-icon': { color: tokens.primaryDeep },
                '&:hover': { bgcolor: tokens.surfaceSoft },
              }}
            />
          ) : null}
        </Box>

        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            pl: { md: 2.5 },
            borderLeft: { md: '1px solid rgba(255,255,255,0.22)' },
            borderTop: { xs: '1px solid rgba(255,255,255,0.22)', md: 'none' },
            pt: { xs: 2.5, md: 0 },
          }}
        >
          {metrics.map((metric, index) => (
            <Box
              key={metric.label}
              sx={{
                py: 1.05,
                borderBottom: index < metrics.length - 1 ? '1px dashed rgba(255,255,255,0.22)' : 'none',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                gap: 1.5,
              }}
            >
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)', fontWeight: 700 }}>
                {metric.label}
              </Typography>
              <Typography
                sx={{
                  fontFamily: displayFont,
                  fontSize: '1.05rem',
                  fontWeight: 800,
                  color: metric.negative ? '#ffd0ca' : '#fff',
                  textAlign: 'right',
                  lineHeight: 1.2,
                }}
              >
                {metric.value}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
