import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import { Box, Card, Chip, Stack, Typography } from '@mui/material';
import type { CogsInput, CogsResult, FixedCosts, UnitsPerDay } from '~/shared/types';
import { clamp, formatCurrency, formatPercent } from '~/shared/format';
import { NumberInput } from '~/web/components/ui/NumberInput';

interface PricingCostCardsProps {
  cogsInput: CogsInput;
  cogsResult: CogsResult;
  onChange: (next: CogsInput) => void;
}

export function PricingCostCards({ cogsInput, cogsResult, onChange }: PricingCostCardsProps) {
  const update = (patch: Partial<CogsInput>) => onChange({ ...cogsInput, ...patch });
  const updateFixed = (key: keyof FixedCosts, value: number) =>
    onChange({ ...cogsInput, fixedCostsMonthly: { ...cogsInput.fixedCostsMonthly, [key]: value } });
  const updateUnits = (key: keyof UnitsPerDay, value: number) =>
    onChange({ ...cogsInput, unitsPerDay: { ...cogsInput.unitsPerDay, [key]: value } });
  const feeTotalPct = cogsInput.platformFeePct + cogsInput.otherVariablePct;
  return (
    <Stack spacing={2}>
      <Card sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.4 }}>
          <Inventory2OutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
          <Typography variant="h6">Other per-portion costs & target margin</Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Costs that apply to every portion sold, beyond ingredients.
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
            gap: 1.25,
          }}
        >
          <NumberInput
            label="Packaging"
            value={cogsInput.packagingCostPerPortion}
            onChange={(value) => update({ packagingCostPerPortion: value })}
            prefix="IDR"
          />
          <NumberInput
            label="Labor / portion"
            value={cogsInput.laborCostPerPortion}
            onChange={(value) => update({ laborCostPerPortion: value })}
            prefix="IDR"
          />
          <NumberInput
            label="Gas, power, water"
            value={cogsInput.utilityCostPerPortion}
            onChange={(value) => update({ utilityCostPerPortion: value })}
            prefix="IDR"
          />
          <NumberInput
            label="Other overhead"
            value={cogsInput.overheadCostPerPortion}
            onChange={(value) => update({ overheadCostPerPortion: value })}
            prefix="IDR"
          />
          <NumberInput
            label="Wastage / spoilage"
            value={cogsInput.wastagePct}
            onChange={(value) => update({ wastagePct: value })}
            suffix="%"
            decimals
            max={90}
          />
          <NumberInput
            label="Delivery commission"
            value={cogsInput.platformFeePct}
            onChange={(value) => update({ platformFeePct: value })}
            suffix="%"
            decimals
            max={90}
          />
          <NumberInput
            label="Other variable costs"
            value={cogsInput.otherVariablePct}
            onChange={(value) => update({ otherVariablePct: value })}
            suffix="%"
            decimals
            max={90}
          />
          <NumberInput
            label="Target net margin"
            value={cogsInput.targetMarginPct}
            onChange={(value) => update({ targetMarginPct: value })}
            suffix="%"
            decimals
            max={85}
          />
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
          Commission + variable costs are charged on the selling price (total {formatPercent(feeTotalPct, 0)}). If most sales are
          direct rather than delivery, lower the commission for a more accurate price recommendation.
        </Typography>
      </Card>

      <Card sx={{ p: 2.5 }}>
        <Stack
          direction="row"
          useFlexGap
          sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5, flexWrap: 'wrap', mb: 1.5 }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <ReceiptLongOutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
            <Box>
              <Typography variant="h6">Monthly fixed costs</Typography>
              <Typography variant="body2" color="text.secondary">
                Costs that occur even with zero sales — used to calculate break-even.
              </Typography>
            </Box>
          </Stack>
          <Chip
            size="small"
            variant="outlined"
            label={`Total ${formatCurrency(cogsResult.fixedCostsMonthlyTotal, { compact: true })}/month`}
          />
        </Stack>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' },
            gap: 1.25,
          }}
        >
          <NumberInput
            label="Rent"
            value={cogsInput.fixedCostsMonthly.rent}
            onChange={(value) => updateFixed('rent', value)}
            prefix="IDR"
          />
          <NumberInput
            label="Salaries"
            value={cogsInput.fixedCostsMonthly.salaries}
            onChange={(value) => updateFixed('salaries', value)}
            prefix="IDR"
          />
          <NumberInput
            label="Utilities & internet"
            value={cogsInput.fixedCostsMonthly.utilities}
            onChange={(value) => updateFixed('utilities', value)}
            prefix="IDR"
          />
          <NumberInput
            label="Equipment depreciation"
            value={cogsInput.fixedCostsMonthly.equipmentDepreciation}
            onChange={(value) => updateFixed('equipmentDepreciation', value)}
            prefix="IDR"
          />
          <NumberInput
            label="Marketing"
            value={cogsInput.fixedCostsMonthly.marketing}
            onChange={(value) => updateFixed('marketing', value)}
            prefix="IDR"
          />
          <NumberInput
            label="Other"
            value={cogsInput.fixedCostsMonthly.other}
            onChange={(value) => updateFixed('other', value)}
            prefix="IDR"
          />
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
          Home-based? Set rent and salaries to IDR 0 for a more realistic break-even.
        </Typography>
      </Card>

      <Card sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.4 }}>
          <CalculateOutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
          <Typography variant="h6">Sales volume scenarios</Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Three portions-per-day scenarios and the number of operating days per month.
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
            gap: 1.25,
          }}
        >
          <NumberInput
            label="Conservative"
            value={cogsInput.unitsPerDay.conservative}
            onChange={(value) => updateUnits('conservative', value)}
            suffix="/ day"
          />
          <NumberInput
            label="Realistic"
            value={cogsInput.unitsPerDay.base}
            onChange={(value) => updateUnits('base', value)}
            suffix="/ day"
          />
          <NumberInput
            label="Optimistic"
            value={cogsInput.unitsPerDay.optimistic}
            onChange={(value) => updateUnits('optimistic', value)}
            suffix="/ day"
          />
          <NumberInput
            label="Operating days / month"
            value={cogsInput.operatingDaysPerMonth}
            min={1}
            max={31}
            onChange={(value) => update({ operatingDaysPerMonth: clamp(Math.round(value), 1, 31) })}
            suffix="days"
          />
        </Box>
      </Card>
    </Stack>
  );
}
