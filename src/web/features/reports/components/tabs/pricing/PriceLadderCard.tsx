import { Button, Card, Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import type { CostModelInput, EconomicsResult } from '~/shared/types';
import { formatAmount } from '~/shared/format';
import { Strong } from '~/web/components/ui/Strong';

interface PriceLadderCardProps {
  costModelInput: CostModelInput;
  costModelResult: EconomicsResult;
  onChange: (next: CostModelInput) => void;
}

export function PriceLadderCard({ costModelInput, costModelResult, onChange }: PriceLadderCardProps) {
  const activeLadder = costModelResult.priceLadder.find((row) => Math.abs(row.price - costModelInput.sellingPrice) < 1);
  const update = (patch: Partial<CostModelInput>) => onChange({ ...costModelInput, ...patch });
  return (
    <Card sx={{ p: 2.5 }}>
      <Typography variant="h6">Price ladder</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
        Prices at different target margins after fees.
      </Typography>
      <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Target margin</TableCell>
              <TableCell align="right">Price</TableCell>
              <TableCell align="right">Net profit / unit</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {costModelResult.priceLadder.map((row) => {
              const active = activeLadder?.marginPct === row.marginPct;
              return (
                <TableRow key={row.marginPct} sx={active ? { bgcolor: 'primary.light' } : undefined}>
                  <TableCell>
                    <Strong>{row.marginPct}%</Strong>{' '}
                    {active ? (
                      <Chip size="small" color="success" label="Active" sx={{ ml: 0.5, height: 20, fontSize: '0.65rem' }} />
                    ) : null}
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    {formatAmount(row.price)}
                  </TableCell>
                  <TableCell align="right" sx={{ color: row.profitPerUnit < 0 ? 'error.main' : undefined, whiteSpace: 'nowrap' }}>
                    {formatAmount(row.profitPerUnit)}
                  </TableCell>
                  <TableCell align="right">
                    <Button
                      size="small"
                      disabled={costModelInput.sellingPrice === row.price}
                      onClick={() => update({ sellingPrice: row.price })}
                    >
                      Use
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.1 }}>
        Prices round up to sensible local price points based on magnitude. Cost profile: cost items{' '}
        {formatAmount(costModelResult.variableCostPerUnit)}, wastage {formatAmount(costModelResult.wastageCostPerUnit)}, packaging{' '}
        {formatAmount(costModelInput.packagingCostPerUnit)}, labor {formatAmount(costModelInput.laborCostPerUnit)}, utilities{' '}
        {formatAmount(costModelInput.utilityCostPerUnit)}, overhead {formatAmount(costModelInput.overheadCostPerUnit)}.
      </Typography>
    </Card>
  );
}
