import { Button, Card, Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import type { CogsInput, CogsResult } from '~/shared/types';
import { formatCurrency } from '~/shared/format';

interface PriceLadderCardProps {
  cogsInput: CogsInput;
  cogsResult: CogsResult;
  onChange: (next: CogsInput) => void;
}

export function PriceLadderCard({ cogsInput, cogsResult, onChange }: PriceLadderCardProps) {
  const activeLadder = cogsResult.priceLadder.find((row) => Math.abs(row.price - cogsInput.sellingPrice) < 1);
  const update = (patch: Partial<CogsInput>) => onChange({ ...cogsInput, ...patch });
  return (
    <Card sx={{ p: 2.5 }}>
      <Typography variant="h6">Price ladder</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
        Prices at different target margins after platform fees.
      </Typography>
      <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Target margin</TableCell>
              <TableCell align="right">Price</TableCell>
              <TableCell align="right">Net profit / portion</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {cogsResult.priceLadder.map((row) => {
              const active = activeLadder?.marginPct === row.marginPct;
              return (
                <TableRow key={row.marginPct} sx={active ? { bgcolor: '#eef7fc' } : undefined}>
                  <TableCell>
                    <strong>{row.marginPct}%</strong>{' '}
                    {active ? (
                      <Chip size="small" color="success" label="Active" sx={{ ml: 0.5, height: 20, fontSize: '0.65rem' }} />
                    ) : null}
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    {formatCurrency(row.price)}
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ color: row.profitPerPortion < 0 ? 'error.main' : undefined, whiteSpace: 'nowrap' }}
                  >
                    {formatCurrency(row.profitPerPortion)}
                  </TableCell>
                  <TableCell align="right">
                    <Button
                      size="small"
                      disabled={cogsInput.sellingPrice === row.price}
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
        Prices round up (IDR 500 below IDR 50K, IDR 1,000 above). Cost profile: ingredients{' '}
        {formatCurrency(cogsResult.ingredientCostPerPortion)}, wastage {formatCurrency(cogsResult.wastageCostPerPortion)},
        packaging {formatCurrency(cogsInput.packagingCostPerPortion)}, labor {formatCurrency(cogsInput.laborCostPerPortion)},
        utilities {formatCurrency(cogsInput.utilityCostPerPortion)}, overhead {formatCurrency(cogsInput.overheadCostPerPortion)}.
      </Typography>
    </Card>
  );
}
