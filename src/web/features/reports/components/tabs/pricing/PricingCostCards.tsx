import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import { Box, Card, Chip, Stack, Typography } from '@mui/material';
import type { CostModelInput, EconomicsResult, FixedCosts, UnitsPerDay } from '~/shared/types';
import { clamp, formatAmount, formatPercent } from '~/shared/format';
import { NumberInput } from '~/web/components/ui/NumberInput';

interface PricingCostCardsProps {
  costModelInput: CostModelInput;
  costModelResult: EconomicsResult;
  onChange: (next: CostModelInput) => void;
}

export function PricingCostCards({ costModelInput, costModelResult, onChange }: PricingCostCardsProps) {
  const update = (patch: Partial<CostModelInput>) => onChange({ ...costModelInput, ...patch });
  const updateFixed = (key: keyof FixedCosts, value: number) =>
    onChange({ ...costModelInput, fixedCostsMonthly: { ...costModelInput.fixedCostsMonthly, [key]: value } });
  const updateUnits = (key: keyof UnitsPerDay, value: number) =>
    onChange({ ...costModelInput, unitsPerDay: { ...costModelInput.unitsPerDay, [key]: value } });
  const feeTotalPct = costModelInput.platformFeePct + costModelInput.otherVariablePct;
  return (
    <Stack spacing={2}>
      <Card sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.4 }}>
          <Inventory2OutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
          <Typography variant="h6">Other per-unit costs & target margin</Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Costs that apply to every unit sold, beyond the cost items above.
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
            gap: 1.25,
          }}
        >
          <NumberInput
            label="Packaging / unit"
            value={costModelInput.packagingCostPerUnit}
            onChange={(value) => update({ packagingCostPerUnit: value })}
          />
          <NumberInput
            label="Labor / unit"
            value={costModelInput.laborCostPerUnit}
            onChange={(value) => update({ laborCostPerUnit: value })}
          />
          <NumberInput
            label="Utilities / unit"
            value={costModelInput.utilityCostPerUnit}
            onChange={(value) => update({ utilityCostPerUnit: value })}
          />
          <NumberInput
            label="Other overhead / unit"
            value={costModelInput.overheadCostPerUnit}
            onChange={(value) => update({ overheadCostPerUnit: value })}
          />
          <NumberInput
            label="Wastage / spoilage"
            value={costModelInput.wastagePct}
            onChange={(value) => update({ wastagePct: value })}
            suffix="%"
            decimals
            max={90}
          />
          <NumberInput
            label="Channel & platform fees"
            value={costModelInput.platformFeePct}
            onChange={(value) => update({ platformFeePct: value })}
            suffix="%"
            decimals
            max={90}
          />
          <NumberInput
            label="Other variable costs"
            value={costModelInput.otherVariablePct}
            onChange={(value) => update({ otherVariablePct: value })}
            suffix="%"
            decimals
            max={90}
          />
          <NumberInput
            label="Target net margin"
            value={costModelInput.targetMarginPct}
            onChange={(value) => update({ targetMarginPct: value })}
            suffix="%"
            decimals
            max={85}
          />
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
          Fees and variable costs are charged on the selling price (total {formatPercent(feeTotalPct, 0)}). If most sales are
          direct rather than through platforms, lower the fee for a more accurate price recommendation.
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
            label={`Total ${formatAmount(costModelResult.fixedCostsMonthlyTotal, { compact: true })}/month`}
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
            value={costModelInput.fixedCostsMonthly.rent}
            onChange={(value) => updateFixed('rent', value)}
          />
          <NumberInput
            label="Salaries"
            value={costModelInput.fixedCostsMonthly.salaries}
            onChange={(value) => updateFixed('salaries', value)}
          />
          <NumberInput
            label="Utilities & internet"
            value={costModelInput.fixedCostsMonthly.utilities}
            onChange={(value) => updateFixed('utilities', value)}
          />
          <NumberInput
            label="Equipment depreciation"
            value={costModelInput.fixedCostsMonthly.equipmentDepreciation}
            onChange={(value) => updateFixed('equipmentDepreciation', value)}
          />
          <NumberInput
            label="Marketing"
            value={costModelInput.fixedCostsMonthly.marketing}
            onChange={(value) => updateFixed('marketing', value)}
          />
          <NumberInput
            label="Other"
            value={costModelInput.fixedCostsMonthly.other}
            onChange={(value) => updateFixed('other', value)}
          />
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
          Home-based or tiny setup? Set rent and salaries to 0 for a more realistic break-even.
        </Typography>
      </Card>

      <Card sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.4 }}>
          <CalculateOutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
          <Typography variant="h6">Sales volume scenarios</Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Three units-per-day scenarios and the number of operating days per month.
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
            value={costModelInput.unitsPerDay.conservative}
            onChange={(value) => updateUnits('conservative', value)}
            suffix="/ day"
          />
          <NumberInput
            label="Realistic"
            value={costModelInput.unitsPerDay.base}
            onChange={(value) => updateUnits('base', value)}
            suffix="/ day"
          />
          <NumberInput
            label="Optimistic"
            value={costModelInput.unitsPerDay.optimistic}
            onChange={(value) => updateUnits('optimistic', value)}
            suffix="/ day"
          />
          <NumberInput
            label="Operating days / month"
            value={costModelInput.operatingDaysPerMonth}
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
