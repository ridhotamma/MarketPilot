import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import { Box, Card, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import type { EconomicsResult } from '~/shared/types';
import { formatAmount, formatNumber, formatPercent } from '~/shared/format';

export function ScenarioProjectionCard({ costModelResult }: { costModelResult: EconomicsResult }) {
  const baseScenario = costModelResult.scenarios.find((scenario) => scenario.key === 'base') ?? costModelResult.scenarios[1];
  const maxAbsProfit = Math.max(1, ...costModelResult.scenarios.map((scenario) => Math.abs(scenario.profitMonthly)));
  return (
    <Card sx={{ p: 2.5 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.4 }}>
        <PaymentsOutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
        <Typography variant="h6">Monthly profit projection</Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.75 }}>
        After direct costs, fees, and all monthly fixed costs.
      </Typography>

      <Box
        sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(3, minmax(0, 1fr))' }, gap: 1.5, mb: 2 }}
      >
        {[
          {
            label: 'Break-even volume',
            value:
              costModelResult.breakEvenUnitsPerMonth !== null
                ? `${formatNumber(Math.ceil(costModelResult.breakEvenUnitsPerMonth))} units/month`
                : '—',
            sub:
              costModelResult.breakEvenUnitsPerDay !== null
                ? `≈ ${Math.ceil(costModelResult.breakEvenUnitsPerDay)} units/day`
                : 'contribution margin ≤ 0',
          },
          {
            label: 'Break-even revenue',
            value: costModelResult.breakEvenRevenueMonthly !== null ? formatAmount(costModelResult.breakEvenRevenueMonthly) : '—',
            sub: 'per month at the active price',
          },
          {
            label: 'Contribution margin',
            value: formatAmount(costModelResult.contributionMarginPerUnit),
            sub: 'per unit, before fixed costs',
          },
        ].map((item) => (
          <Box key={item.label} sx={{ p: 1.5, borderRadius: 3, bgcolor: '#f6f9fa', border: '1px solid', borderColor: 'divider' }}>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ fontWeight: 750, textTransform: 'uppercase', letterSpacing: '0.05em' }}
            >
              {item.label}
            </Typography>
            <Typography
              sx={{
                fontFamily: "'Figtree Variable', Figtree, sans-serif",
                fontSize: '1.3rem',
                fontWeight: 800,
                mt: 0.3,
                lineHeight: 1.2,
              }}
            >
              {item.value}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {item.sub}
            </Typography>
          </Box>
        ))}
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.9, mb: 2 }}>
        {costModelResult.scenarios.map((scenario) => (
          <Stack key={scenario.key} direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, width: 82, flex: 'none' }}>
              {scenario.label}
            </Typography>
            <Box sx={{ flex: 1, height: 9, borderRadius: 99, bgcolor: '#ecf1f5', overflow: 'hidden' }}>
              <Box
                sx={{
                  height: '100%',
                  borderRadius: 99,
                  width: `${Math.max(3, (Math.abs(scenario.profitMonthly) / maxAbsProfit) * 100)}%`,
                  background:
                    scenario.profitMonthly >= 0
                      ? 'linear-gradient(90deg, #249edc, #249edc)'
                      : 'linear-gradient(90deg, #b42318, #b42318)',
                }}
              />
            </Box>
            <Typography
              variant="caption"
              sx={{
                fontWeight: 750,
                width: 82,
                textAlign: 'right',
                flex: 'none',
                color: scenario.profitMonthly < 0 ? 'error.main' : 'text.primary',
              }}
            >
              {formatAmount(scenario.profitMonthly, { compact: true })}
            </Typography>
          </Stack>
        ))}
      </Box>

      <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
        <Table size="small" sx={{ minWidth: 700 }}>
          <TableHead>
            <TableRow>
              <TableCell>Scenario</TableCell>
              <TableCell align="right">Units/day</TableCell>
              <TableCell align="right">Revenue/month</TableCell>
              <TableCell align="right">Direct costs + fees</TableCell>
              <TableCell align="right">Fixed costs</TableCell>
              <TableCell align="right">Net profit</TableCell>
              <TableCell align="right">Margin</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {costModelResult.scenarios.map((scenario) => (
              <TableRow key={scenario.key} sx={scenario.key === 'base' ? { bgcolor: '#eef7fc' } : undefined}>
                <TableCell>
                  <Typography variant="body2" sx={{ fontWeight: 750 }}>
                    {scenario.label}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {formatNumber(scenario.unitsPerMonth)} units/mo
                  </Typography>
                </TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  {scenario.unitsPerDay}
                </TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  {formatAmount(scenario.revenueMonthly, { compact: true })}
                </TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  {formatAmount(scenario.directCostsMonthly + scenario.feesMonthly, { compact: true })}
                </TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  {formatAmount(scenario.fixedMonthly, { compact: true })}
                </TableCell>
                <TableCell
                  align="right"
                  sx={{
                    fontWeight: 750,
                    whiteSpace: 'nowrap',
                    color: scenario.profitMonthly < 0 ? 'error.main' : 'success.main',
                  }}
                >
                  {formatAmount(scenario.profitMonthly, { compact: true })}
                </TableCell>
                <TableCell
                  align="right"
                  sx={{ whiteSpace: 'nowrap', color: scenario.netMarginPct < 0 ? 'error.main' : undefined }}
                >
                  {formatPercent(scenario.netMarginPct)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
        Break-even = monthly fixed costs {formatAmount(costModelResult.fixedCostsMonthlyTotal, { compact: true })} ÷ contribution
        margin {formatAmount(costModelResult.contributionMarginPerUnit)}/unit. Annual profit in the realistic scenario:{' '}
        <strong>{baseScenario ? formatAmount(baseScenario.profitYearly, { compact: true }) : '—'}</strong>.
      </Typography>
    </Card>
  );
}
