import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { Alert, Box, Button, Chip, Typography } from '@mui/material';
import type { AnalysisReport, CogsInput, CogsResult, CategoryOption } from '~/shared/types';
import { formatCurrency, formatNumber, formatPercent } from '~/shared/format';
import { SectionHeading } from '~/web/components/ui/SectionHeading';
import { StatCard } from '~/web/components/ui/StatCard';
import { DraftNotesCard } from '~/web/features/reports/components/tabs/pricing/DraftNotesCard';
import { IngredientTable } from '~/web/features/reports/components/tabs/pricing/IngredientTable';
import { PriceLadderCard } from '~/web/features/reports/components/tabs/pricing/PriceLadderCard';
import { PriceRecommendationCard } from '~/web/features/reports/components/tabs/pricing/PriceRecommendationCard';
import { PricingCostCards } from '~/web/features/reports/components/tabs/pricing/PricingCostCards';
import { ScenarioProjectionCard } from '~/web/features/reports/components/tabs/pricing/ScenarioProjectionCard';

interface PricingTabProps {
  report: AnalysisReport;
  cogsInput: CogsInput;
  cogsResult: CogsResult;
  isEdited: boolean;
  categoryConfig?: CategoryOption;
  onChange: (next: CogsInput) => void;
  onReset: () => void;
}

export function PricingTab({ report, cogsInput, cogsResult, isEdited, categoryConfig, onChange, onReset }: PricingTabProps) {
  const { pricing, cogs } = report;
  const baseScenario = cogsResult.scenarios.find((scenario) => scenario.key === 'base') ?? cogsResult.scenarios[1];
  const feeTotalPct = cogsInput.platformFeePct + cogsInput.otherVariablePct;
  const days = cogsInput.operatingDaysPerMonth;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <SectionHeading
        eyebrow="Pricing & COGS"
        title="Recalculate COGS"
        accent="and price in seconds."
        subtitle="Change ingredients, packaging, fees, or price — every number, margin, break-even point, and profit scenario updates live in your browser."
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
              label={`Based on ${report.ai.status === 'ai' ? 'AI + calculator' : 'category draft'}`}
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
          label="Direct COGS / portion"
          value={formatCurrency(cogsResult.directCostPerPortion)}
          sub="Ingredients + wastage + packaging + labor + utilities + overhead"
        />
        <StatCard
          label="Active selling price"
          value={formatCurrency(cogsResult.sellingPrice)}
          sub={`Platform & variable fees ${formatPercent(feeTotalPct, 0)}`}
          accent
        />
        <StatCard
          label="Gross profit / portion"
          value={formatCurrency(cogsResult.grossProfitPerPortion)}
          valueColor={cogsResult.grossProfitPerPortion < 0 ? 'error.main' : undefined}
          sub={`Gross margin ${formatPercent(cogsResult.grossMarginPct)} · food cost ${formatPercent(cogsResult.foodCostPct)}`}
        />
        <StatCard
          label="Net profit / portion"
          value={formatCurrency(cogsResult.netProfitPerPortion)}
          valueColor={cogsResult.netProfitPerPortion < 0 ? 'error.main' : undefined}
          sub={`After fees ${formatPercent(feeTotalPct, 0)} · net margin ${formatPercent(cogsResult.netMarginPct)}`}
        />
        <StatCard
          label="Break-even point"
          value={
            cogsResult.breakEvenUnitsPerDay !== null ? `${Math.ceil(cogsResult.breakEvenUnitsPerDay)} / day` : 'Not reachable'
          }
          sub={
            cogsResult.breakEvenUnitsPerMonth !== null
              ? `≈ ${formatNumber(Math.ceil(cogsResult.breakEvenUnitsPerMonth))} portions/month · ${formatCurrency(cogsResult.breakEvenRevenueMonthly ?? 0, { compact: true })}/month`
              : 'Contribution margin is not positive yet'
          }
        />
        <StatCard
          label="Monthly net profit (realistic)"
          value={baseScenario ? formatCurrency(baseScenario.profitMonthly) : '—'}
          valueColor={(baseScenario?.profitMonthly ?? 0) < 0 ? 'error.main' : undefined}
          sub={
            baseScenario
              ? `${baseScenario.unitsPerDay} portions/day × ${days} days · margin ${formatPercent(baseScenario.netMarginPct)}`
              : ''
          }
        />
      </Box>

      {cogsResult.warnings.length > 0 ? (
        <Alert severity={cogsResult.isValid ? 'warning' : 'error'} icon={<WarningAmberRoundedIcon />}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            Cost structure notes
          </Typography>
          <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2.25 }}>
            {cogsResult.warnings.slice(0, 6).map((warning, index) => (
              <li key={index}>
                <Typography variant="body2">{warning}</Typography>
              </li>
            ))}
          </Box>
        </Alert>
      ) : (
        <Alert severity="success" icon={<CheckCircleRoundedIcon />}>
          Cost structure is valid: price is above COGS, contribution margin is positive, and break-even is reachable.
        </Alert>
      )}

      <IngredientTable cogsInput={cogsInput} cogsResult={cogsResult} onChange={onChange} />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.1fr) minmax(0, 0.9fr)' },
          gap: 2.5,
          alignItems: 'start',
        }}
      >
        <PricingCostCards cogsInput={cogsInput} cogsResult={cogsResult} onChange={onChange} />

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <PriceRecommendationCard
            pricing={pricing}
            cogsInput={cogsInput}
            cogsResult={cogsResult}
            categoryConfig={categoryConfig}
            onChange={onChange}
          />
          <PriceLadderCard cogsInput={cogsInput} cogsResult={cogsResult} onChange={onChange} />
          <DraftNotesCard cogs={cogs} />
        </Box>
      </Box>

      <ScenarioProjectionCard cogsResult={cogsResult} />
    </Box>
  );
}
