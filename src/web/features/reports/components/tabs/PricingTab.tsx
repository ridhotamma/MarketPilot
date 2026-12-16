import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { Alert, Box, Button, Chip, Typography } from '@mui/material';
import type { AnalysisReport, CategoryOption, CostModelInput, EconomicsResult } from '~/shared/types';
import { formatAmount, formatNumber, formatPercent } from '~/shared/format';
import { SectionHeading } from '~/web/components/ui/SectionHeading';
import { StatCard } from '~/web/components/ui/StatCard';
import { CostItemTable } from '~/web/features/reports/components/tabs/pricing/CostItemTable';
import { DraftNotesCard } from '~/web/features/reports/components/tabs/pricing/DraftNotesCard';
import { PriceLadderCard } from '~/web/features/reports/components/tabs/pricing/PriceLadderCard';
import { PriceRecommendationCard } from '~/web/features/reports/components/tabs/pricing/PriceRecommendationCard';
import { PricingCostCards } from '~/web/features/reports/components/tabs/pricing/PricingCostCards';
import { ScenarioProjectionCard } from '~/web/features/reports/components/tabs/pricing/ScenarioProjectionCard';

interface PricingTabProps {
  report: AnalysisReport;
  costModelInput: CostModelInput;
  costModelResult: EconomicsResult;
  isEdited: boolean;
  categoryConfig?: CategoryOption;
  onChange: (next: CostModelInput) => void;
  onReset: () => void;
}

export function PricingTab({
  report,
  costModelInput,
  costModelResult,
  isEdited,
  categoryConfig,
  onChange,
  onReset,
}: PricingTabProps) {
  const { pricing, economics } = report;
  const baseScenario = costModelResult.scenarios.find((scenario) => scenario.key === 'base') ?? costModelResult.scenarios[1];
  const feeTotalPct = costModelInput.platformFeePct + costModelInput.otherVariablePct;
  const days = costModelInput.operatingDaysPerMonth;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <SectionHeading
        eyebrow="Pricing & costs"
        title="Recalculate unit economics"
        accent="and price in seconds."
        subtitle="Change cost items, packaging, fees, or price — every number, margin, break-even point, and profit scenario updates live in your browser."
        action={
          isEdited ? (
            <>
              <Chip size="small" color="warning" label="Numbers edited" />
              <Button size="small" variant="outlined" startIcon={<RefreshRoundedIcon />} onClick={onReset}>
                Reset to recommendation
              </Button>
            </>
          ) : (
            <Chip
              size="small"
              color="primary"
              icon={<CheckCircleRoundedIcon sx={{ fontSize: 14 }} />}
              label={`Based on ${report.ai.status === 'ai' ? 'AI + calculator' : 'template draft'}`}
            />
          )
        }
      />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' },
          gap: 2,
        }}
      >
        <StatCard
          label="Direct cost / unit"
          value={formatAmount(costModelResult.directCostPerUnit)}
          sub="Cost items + wastage + packaging + labor + utilities + overhead"
        />
        <StatCard
          label="Active selling price"
          value={formatAmount(costModelResult.sellingPrice)}
          sub={`Platform & variable fees ${formatPercent(feeTotalPct, 0)}`}
          accent
        />
        <StatCard
          label="Gross profit / unit"
          value={formatAmount(costModelResult.grossProfitPerUnit)}
          valueColor={costModelResult.grossProfitPerUnit < 0 ? 'error.main' : undefined}
          sub={`Gross margin ${formatPercent(costModelResult.grossMarginPct)} · cost items ${formatPercent(costModelResult.variableCostPct)}`}
        />
        <StatCard
          label="Net profit / unit"
          value={formatAmount(costModelResult.netProfitPerUnit)}
          valueColor={costModelResult.netProfitPerUnit < 0 ? 'error.main' : undefined}
          sub={`After fees ${formatPercent(feeTotalPct, 0)} · net margin ${formatPercent(costModelResult.netMarginPct)}`}
        />
        <StatCard
          label="Break-even point"
          value={
            costModelResult.breakEvenUnitsPerDay !== null
              ? `${Math.ceil(costModelResult.breakEvenUnitsPerDay)} / day`
              : 'Not reachable'
          }
          sub={
            costModelResult.breakEvenUnitsPerMonth !== null
              ? `≈ ${formatNumber(Math.ceil(costModelResult.breakEvenUnitsPerMonth))} units/month · ${formatAmount(costModelResult.breakEvenRevenueMonthly ?? 0, { compact: true })}/month`
              : 'Contribution margin is not positive yet'
          }
        />
        <StatCard
          label="Monthly net profit (realistic)"
          value={baseScenario ? formatAmount(baseScenario.profitMonthly) : '—'}
          valueColor={(baseScenario?.profitMonthly ?? 0) < 0 ? 'error.main' : undefined}
          sub={
            baseScenario
              ? `${baseScenario.unitsPerDay} units/day × ${days} days · margin ${formatPercent(baseScenario.netMarginPct)}`
              : ''
          }
        />
      </Box>

      {costModelResult.warnings.length > 0 ? (
        <Alert severity={costModelResult.isValid ? 'warning' : 'error'} icon={<WarningAmberRoundedIcon />}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            Cost structure notes
          </Typography>
          <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2.25 }}>
            {costModelResult.warnings.slice(0, 6).map((warning, index) => (
              <li key={index}>
                <Typography variant="body2">{warning}</Typography>
              </li>
            ))}
          </Box>
        </Alert>
      ) : (
        <Alert severity="success" icon={<CheckCircleRoundedIcon />}>
          Cost structure is valid: price is above direct cost, contribution margin is positive, and break-even is reachable.
        </Alert>
      )}

      <CostItemTable costModelInput={costModelInput} costModelResult={costModelResult} onChange={onChange} />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.1fr) minmax(0, 0.9fr)' },
          gap: 2.5,
          alignItems: 'start',
        }}
      >
        <PricingCostCards costModelInput={costModelInput} costModelResult={costModelResult} onChange={onChange} />

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <PriceRecommendationCard
            pricing={pricing}
            costModelInput={costModelInput}
            costModelResult={costModelResult}
            categoryConfig={categoryConfig}
            onChange={onChange}
          />
          <PriceLadderCard costModelInput={costModelInput} costModelResult={costModelResult} onChange={onChange} />
          <DraftNotesCard economics={economics} />
        </Box>
      </Box>

      <ScenarioProjectionCard costModelResult={costModelResult} />
    </Box>
  );
}
