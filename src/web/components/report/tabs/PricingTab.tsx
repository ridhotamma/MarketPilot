import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import ShoppingBasketOutlinedIcon from '@mui/icons-material/ShoppingBasketOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
} from '@mui/material';
import type { AnalysisReport, CogsInput, CogsResult, FixedCosts, Ingredient, PriceBand, UnitsPerDay } from '~/shared/types';
import { clamp, formatCurrency, formatNumber, formatPercent } from '~/shared/format';
import type { CategoryOption } from '~/shared/types';
import { NumberInput } from '~/web/components/common/NumberInput';
import { SectionHeading } from '~/web/components/common/SectionHeading';
import { StatCard } from '~/web/components/common/StatCard';
import { Stack, Typography } from '~/web/components/common/primitives';

const UNIT_OPTIONS = ['gram', 'kg', 'ons', 'ml', 'liter', 'pcs', 'portion', 'set', 'sheet', 'pack'];

const compactCellSx = {
  '& .MuiInputBase-input': { fontSize: '0.8rem', paddingTop: '7px', paddingBottom: '7px', paddingLeft: '8px', paddingRight: '8px' },
  '& .MuiInputAdornment-root': { marginLeft: 0 },
  '& .MuiInputAdornment-root .MuiTypography-root': { fontSize: '0.62rem', fontWeight: 700 },
};

interface PricingTabProps {
  report: AnalysisReport;
  cogsInput: CogsInput;
  cogsResult: CogsResult;
  isEdited: boolean;
  categoryConfig?: CategoryOption;
  onChange: (next: CogsInput) => void;
  onReset: () => void;
}

function PriceBandBar({ band, price, recommended }: { band?: PriceBand; price: number; recommended: number }) {
  if (!band) return null;
  const low = Math.max(0, Math.min(band.budget[0], price, recommended) * 0.85);
  const high = Math.max(band.premium[1], price, recommended) * 1.08;
  const span = Math.max(1, high - low);
  const pos = (value: number) => clamp(((value - low) / span) * 100, 0, 100);
  const segment = (range: [number, number], bg: string, label: string) => {
    const left = pos(range[0]);
    const width = Math.max(2, pos(range[1]) - left);
    return (
      <Box sx={{ position: 'absolute', top: 0, height: 36, left: `${left}%`, width: `${width}%`, bgcolor: bg, borderRadius: 2.5, color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', whiteSpace: 'nowrap', px: 0.5 }}>
        <Typography sx={{ fontSize: '0.62rem', fontWeight: 800, letterSpacing: '0.04em', textTransform: 'uppercase', lineHeight: 1.1 }}>{label}</Typography>
        <Typography sx={{ fontSize: '0.56rem', opacity: 0.86, lineHeight: 1.15 }}>{formatCurrency(range[0], { compact: true })}–{formatCurrency(range[1], { compact: true })}</Typography>
      </Box>
    );
  };
  return (
    <Box sx={{ position: 'relative', pt: 4, pb: 0.5, my: 0.5 }}>
      <Box sx={{ position: 'relative', height: 36, borderRadius: 2.5, bgcolor: '#F4EDDD' }}>
        {segment(band.budget, '#6F9C81', 'Budget')}
        {segment(band.standard, '#15503B', 'Standard')}
        {segment(band.premium, 'linear-gradient(90deg, #D99B32, #C97F1D)', 'Premium')}
        <Box sx={{ position: 'absolute', top: -32, left: `${pos(price)}%`, transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', pointerEvents: 'none', zIndex: 2 }}>
          <Box sx={{ px: 0.9, py: 0.3, borderRadius: 1.5, bgcolor: 'secondary.main', color: '#fff', fontSize: '0.64rem', fontWeight: 800, whiteSpace: 'nowrap', boxShadow: '0 6px 12px -6px rgba(226,92,39,0.8)' }}>
            {formatCurrency(price, { compact: true })}
          </Box>
          <Box sx={{ width: 0, height: 0, borderLeft: '5px solid transparent', borderRight: '5px solid transparent', borderTop: '6px solid #E25C27' }} />
        </Box>
      </Box>
    </Box>
  );
}

export function PricingTab({ report, cogsInput, cogsResult, isEdited, categoryConfig, onChange, onReset }: PricingTabProps) {
  const { pricing, cogs } = report;
  const breakdownById = new Map(cogsResult.ingredientBreakdown.map((item) => [item.id, item]));
  const baseScenario = cogsResult.scenarios.find((scenario) => scenario.key === 'base') ?? cogsResult.scenarios[1];
  const maxAbsProfit = Math.max(1, ...cogsResult.scenarios.map((scenario) => Math.abs(scenario.profitMonthly)));
  const feeTotalPct = cogsInput.platformFeePct + cogsInput.otherVariablePct;
  const activeLadder = cogsResult.priceLadder.find((row) => Math.abs(row.price - cogsInput.sellingPrice) < 1);
  const days = cogsInput.operatingDaysPerMonth;

  const update = (patch: Partial<CogsInput>) => onChange({ ...cogsInput, ...patch });
  const updateFixed = (key: keyof FixedCosts, value: number) => onChange({ ...cogsInput, fixedCostsMonthly: { ...cogsInput.fixedCostsMonthly, [key]: value } });
  const updateUnits = (key: keyof UnitsPerDay, value: number) => onChange({ ...cogsInput, unitsPerDay: { ...cogsInput.unitsPerDay, [key]: value } });
  const updateIngredient = (id: string, patch: Partial<Ingredient>) =>
    onChange({ ...cogsInput, ingredients: cogsInput.ingredients.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  const addIngredient = () =>
    onChange({
      ...cogsInput,
      ingredients: [
        ...cogsInput.ingredients,
        { id: `ingredient-new-${Date.now()}-${Math.floor(Math.random() * 1000)}`, name: 'New ingredient', qtyPerPortion: 100, unit: 'gram', packPrice: 20_000, packSize: 1, packUnit: 'kg' },
      ],
    });
  const removeIngredient = (id: string) => onChange({ ...cogsInput, ingredients: cogsInput.ingredients.filter((item) => item.id !== id) });

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.25 }}>
      <SectionHeading
        eyebrow="Pricing & COGS"
        title="Recalculate COGS and price in seconds."
        subtitle="Change ingredients, packaging, fees, or price — every number, margin, break-even point, and profit scenario updates live in your browser."
        action={
          isEdited ? (
            <>
              <Chip size="small" color="warning" label="Numbers edited" />
              <Button size="small" startIcon={<RefreshRoundedIcon />} onClick={onReset}>Reset to recommendation</Button>
            </>
          ) : (
            <Chip size="small" color="success" icon={<CheckCircleRoundedIcon sx={{ fontSize: 14 }} />} label={`Based on ${report.ai.status === 'ai' ? 'AI + calculator' : 'category draft'}`} />
          )
        }
      />

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' }, gap: 1.5 }}>
        <StatCard label="Direct COGS / portion" value={formatCurrency(cogsResult.directCostPerPortion)} sub="Ingredients + wastage + packaging + labor + utilities + overhead" />
        <StatCard label="Active selling price" value={formatCurrency(cogsResult.sellingPrice)} sub={`Platform & variable fees ${formatPercent(feeTotalPct, 0)}`} accent />
        <StatCard label="Gross profit / portion" value={formatCurrency(cogsResult.grossProfitPerPortion)} valueColor={cogsResult.grossProfitPerPortion < 0 ? 'error.main' : undefined} sub={`Gross margin ${formatPercent(cogsResult.grossMarginPct)} · food cost ${formatPercent(cogsResult.foodCostPct)}`} />
        <StatCard label="Net profit / portion" value={formatCurrency(cogsResult.netProfitPerPortion)} valueColor={cogsResult.netProfitPerPortion < 0 ? 'error.main' : undefined} sub={`After fees ${formatPercent(feeTotalPct, 0)} · net margin ${formatPercent(cogsResult.netMarginPct)}`} />
        <StatCard label="Break-even point" value={cogsResult.breakEvenUnitsPerDay !== null ? `${Math.ceil(cogsResult.breakEvenUnitsPerDay)} / day` : 'Not reachable'} sub={cogsResult.breakEvenUnitsPerMonth !== null ? `≈ ${formatNumber(Math.ceil(cogsResult.breakEvenUnitsPerMonth))} portions/month · ${formatCurrency(cogsResult.breakEvenRevenueMonthly ?? 0, { compact: true })}/month` : 'Contribution margin is not positive yet'} />
        <StatCard label="Monthly net profit (realistic)" value={baseScenario ? formatCurrency(baseScenario.profitMonthly) : '—'} valueColor={(baseScenario?.profitMonthly ?? 0) < 0 ? 'error.main' : undefined} sub={baseScenario ? `${baseScenario.unitsPerDay} portions/day × ${days} days · margin ${formatPercent(baseScenario.netMarginPct)}` : ''} />
      </Box>

      {cogsResult.warnings.length > 0 ? (
        <Alert severity={cogsResult.isValid ? 'warning' : 'error'} icon={<WarningAmberRoundedIcon />}>
          <Typography variant="body2" fontWeight={750}>Cost structure notes</Typography>
          <Box component="ul" sx={{ m: 0, mt: 0.4, pl: 2.25 }}>
            {cogsResult.warnings.slice(0, 6).map((warning, index) => <li key={index}><Typography variant="body2">{warning}</Typography></li>)}
          </Box>
        </Alert>
      ) : (
        <Alert severity="success" icon={<CheckCircleRoundedIcon />}>Cost structure is valid: price is above COGS, contribution margin is positive, and break-even is reachable.</Alert>
      )}

      <datalist id="unit-options">{UNIT_OPTIONS.map((unit) => <option key={unit} value={unit} />)}</datalist>

      <Card sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.4 }}>
          <ShoppingBasketOutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
          <Typography variant="h6">Ingredients per portion</Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Enter the quantity used for <strong>one portion</strong> and the pack price/size when buying. Units convert automatically (gram/kg, ml/liter, pcs/portion/sheet).
        </Typography>
        <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
          <Table size="small" sx={{ minWidth: 860, tableLayout: 'fixed' }}>
            <TableHead>
              <TableRow>
                <TableCell>Ingredient</TableCell>
                <TableCell sx={{ width: 86 }}>Qty / portion</TableCell>
                <TableCell sx={{ width: 108 }}>Unit</TableCell>
                <TableCell sx={{ width: 146 }}>Pack price</TableCell>
                <TableCell sx={{ width: 78 }}>Pack size</TableCell>
                <TableCell sx={{ width: 88 }}>Pack unit</TableCell>
                <TableCell align="right" sx={{ width: 118 }}>Cost / portion</TableCell>
                <TableCell sx={{ width: 40 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {cogsInput.ingredients.map((ingredient) => {
                const item = breakdownById.get(ingredient.id);
                return (
                  <TableRow key={ingredient.id} sx={item?.warning ? { bgcolor: 'rgba(251,240,215,0.45)' } : undefined}>
                    <TableCell>
                      <TextField fullWidth sx={compactCellSx} value={ingredient.name} onChange={(event) => updateIngredient(ingredient.id, { name: event.target.value })} slotProps={{ htmlInput: { 'aria-label': 'Ingredient name' } }} />
                    </TableCell>
                    <TableCell>
                      <NumberInput sx={compactCellSx} value={ingredient.qtyPerPortion} decimals onChange={(value) => updateIngredient(ingredient.id, { qtyPerPortion: value })} ariaLabel={`${ingredient.name} quantity per portion`} />
                    </TableCell>
                    <TableCell>
                      <TextField fullWidth sx={compactCellSx} value={ingredient.unit} onChange={(event) => updateIngredient(ingredient.id, { unit: event.target.value })} slotProps={{ htmlInput: { list: 'unit-options', 'aria-label': `${ingredient.name} unit` } }} />
                    </TableCell>
                    <TableCell>
                      <NumberInput sx={compactCellSx} value={ingredient.packPrice} onChange={(value) => updateIngredient(ingredient.id, { packPrice: value })} prefix="IDR" ariaLabel={`${ingredient.name} pack price`} />
                    </TableCell>
                    <TableCell>
                      <NumberInput sx={compactCellSx} value={ingredient.packSize} decimals min={0.0001} onChange={(value) => updateIngredient(ingredient.id, { packSize: value })} ariaLabel={`${ingredient.name} pack size`} />
                    </TableCell>
                    <TableCell>
                      <TextField fullWidth sx={compactCellSx} value={ingredient.packUnit} onChange={(event) => updateIngredient(ingredient.id, { packUnit: event.target.value })} slotProps={{ htmlInput: { list: 'unit-options', 'aria-label': `${ingredient.name} pack unit` } }} />
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap', fontWeight: 750, minWidth: 110 }}>
                      {formatCurrency(item?.costPerPortion ?? 0)}
                      {item?.warning ? (
                        <Tooltip title={item.warning}>
                          <WarningAmberRoundedIcon sx={{ fontSize: 15, color: 'warning.main', ml: 0.4, verticalAlign: '-2px' }} />
                        </Tooltip>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <IconButton size="small" aria-label={`Remove ${ingredient.name}`} onClick={() => removeIngredient(ingredient.id)} sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}>
                        <DeleteOutlineRoundedIcon sx={{ fontSize: 17 }} />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })}
              {cogsInput.ingredients.length === 0 ? (
                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 3, color: 'text.secondary' }}>No ingredients yet. Click “Add ingredient” to start calculating.</TableCell></TableRow>
              ) : null}
            </TableBody>
            <TableFooter>
              <TableRow sx={{ '& td': { bgcolor: '#FBF6EA', borderBottom: 'none', fontWeight: 750 } }}>
                <TableCell colSpan={6}>Total ingredient cost / portion <Typography component="span" variant="caption" color="text.secondary">({formatPercent(cogsResult.sellingPrice > 0 ? (cogsResult.ingredientCostPerPortion / cogsResult.sellingPrice) * 100 : 0)} of selling price)</Typography></TableCell>
                <TableCell align="right" sx={{ color: 'primary.main' }}>{formatCurrency(cogsResult.ingredientCostPerPortion)}</TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          </Table>
        </TableContainer>
        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 1.25 }}>
          <Button size="small" variant="outlined" startIcon={<AddRoundedIcon />} onClick={addIngredient}>Add ingredient</Button>
          <Typography variant="caption" color="text.secondary">Mismatched units (e.g. gram vs liter) show a warning icon on the row.</Typography>
        </Stack>
      </Card>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.1fr) minmax(0, 0.9fr)' }, gap: 2, alignItems: 'start' }}>
        <Stack spacing={2}>
          <Card sx={{ p: 2.5 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.4 }}>
              <Inventory2OutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
              <Typography variant="h6">Other per-portion costs & target margin</Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Costs that apply to every portion sold, beyond ingredients.</Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 1.25 }}>
              <NumberInput label="Packaging" value={cogsInput.packagingCostPerPortion} onChange={(value) => update({ packagingCostPerPortion: value })} prefix="IDR" />
              <NumberInput label="Labor / portion" value={cogsInput.laborCostPerPortion} onChange={(value) => update({ laborCostPerPortion: value })} prefix="IDR" />
              <NumberInput label="Gas, power, water" value={cogsInput.utilityCostPerPortion} onChange={(value) => update({ utilityCostPerPortion: value })} prefix="IDR" />
              <NumberInput label="Other overhead" value={cogsInput.overheadCostPerPortion} onChange={(value) => update({ overheadCostPerPortion: value })} prefix="IDR" />
              <NumberInput label="Wastage / spoilage" value={cogsInput.wastagePct} onChange={(value) => update({ wastagePct: value })} suffix="%" decimals max={90} />
              <NumberInput label="Delivery commission" value={cogsInput.platformFeePct} onChange={(value) => update({ platformFeePct: value })} suffix="%" decimals max={90} />
              <NumberInput label="Other variable costs" value={cogsInput.otherVariablePct} onChange={(value) => update({ otherVariablePct: value })} suffix="%" decimals max={90} />
              <NumberInput label="Target net margin" value={cogsInput.targetMarginPct} onChange={(value) => update({ targetMarginPct: value })} suffix="%" decimals max={85} />
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
              Commission + variable costs are charged on the selling price (total {formatPercent(feeTotalPct, 0)}). If most sales are direct rather than delivery, lower the commission for a more accurate price recommendation.
            </Typography>
          </Card>

          <Card sx={{ p: 2.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1.5} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <ReceiptLongOutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
                <Box>
                  <Typography variant="h6">Monthly fixed costs</Typography>
                  <Typography variant="body2" color="text.secondary">Costs that occur even with zero sales — used to calculate break-even.</Typography>
                </Box>
              </Stack>
              <Chip size="small" variant="outlined" label={`Total ${formatCurrency(cogsResult.fixedCostsMonthlyTotal, { compact: true })}/month`} />
            </Stack>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' }, gap: 1.25 }}>
              <NumberInput label="Rent" value={cogsInput.fixedCostsMonthly.rent} onChange={(value) => updateFixed('rent', value)} prefix="IDR" />
              <NumberInput label="Salaries" value={cogsInput.fixedCostsMonthly.salaries} onChange={(value) => updateFixed('salaries', value)} prefix="IDR" />
              <NumberInput label="Utilities & internet" value={cogsInput.fixedCostsMonthly.utilities} onChange={(value) => updateFixed('utilities', value)} prefix="IDR" />
              <NumberInput label="Equipment depreciation" value={cogsInput.fixedCostsMonthly.equipmentDepreciation} onChange={(value) => updateFixed('equipmentDepreciation', value)} prefix="IDR" />
              <NumberInput label="Marketing" value={cogsInput.fixedCostsMonthly.marketing} onChange={(value) => updateFixed('marketing', value)} prefix="IDR" />
              <NumberInput label="Other" value={cogsInput.fixedCostsMonthly.other} onChange={(value) => updateFixed('other', value)} prefix="IDR" />
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>Home-based? Set rent and salaries to IDR 0 for a more realistic break-even.</Typography>
          </Card>

          <Card sx={{ p: 2.5 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.4 }}>
              <CalculateOutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
              <Typography variant="h6">Sales volume scenarios</Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Three portions-per-day scenarios and the number of operating days per month.</Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 1.25 }}>
              <NumberInput label="Conservative" value={cogsInput.unitsPerDay.conservative} onChange={(value) => updateUnits('conservative', value)} suffix="/ day" />
              <NumberInput label="Realistic" value={cogsInput.unitsPerDay.base} onChange={(value) => updateUnits('base', value)} suffix="/ day" />
              <NumberInput label="Optimistic" value={cogsInput.unitsPerDay.optimistic} onChange={(value) => updateUnits('optimistic', value)} suffix="/ day" />
              <NumberInput label="Operating days / month" value={cogsInput.operatingDaysPerMonth} min={1} max={31} onChange={(value) => update({ operatingDaysPerMonth: clamp(Math.round(value), 1, 31) })} suffix="days" />
            </Box>
          </Card>
        </Stack>

        <Stack spacing={2}>
          <Card sx={{ p: 2.5, borderColor: 'rgba(226,92,39,0.32)', background: 'linear-gradient(170deg, #FFFDF8, #FDF7EC)' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1.5} flexWrap="wrap" useFlexGap sx={{ mb: 0.75 }}>
              <Box>
                <Typography variant="h6">Price recommendation</Typography>
                <Typography variant="body2" color="text.secondary">{pricing.strategy}</Typography>
              </Box>
              <Chip size="small" color="success" label={`Target margin ${Math.round(cogsInput.targetMarginPct)}%`} />
            </Stack>
            <Stack direction="row" alignItems="baseline" spacing={0.75}>
              <Typography sx={{ fontFamily: "'Fraunces Variable', Georgia, serif", fontSize: { xs: '2.3rem', md: '2.7rem' }, fontWeight: 600, letterSpacing: '-0.025em', color: '#0C2B21', lineHeight: 1 }}>{formatCurrency(pricing.recommendedPrice)}</Typography>
              <Typography variant="body2" color="text.secondary">/ portion</Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
              Standard market band: <strong>{formatCurrency(pricing.priceMin)}</strong> – <strong>{formatCurrency(pricing.priceMax)}</strong>
              {pricing.psychologicalPrice && pricing.psychologicalPrice !== pricing.recommendedPrice ? ` · psychological price ${formatCurrency(pricing.psychologicalPrice)}` : ''}
            </Typography>
            <PriceBandBar band={categoryConfig?.priceBand} price={cogsInput.sellingPrice} recommended={pricing.recommendedPrice} />

            <Box sx={{ p: 1.5, borderRadius: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'rgba(255,255,255,0.7)', mt: 1.25 }}>
              <NumberInput label="Active selling price" value={cogsInput.sellingPrice} onChange={(value) => update({ sellingPrice: value })} prefix="IDR" />
              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                <Button size="small" variant="outlined" disabled={cogsInput.sellingPrice === pricing.recommendedPrice} onClick={() => update({ sellingPrice: pricing.recommendedPrice })}>Use report price ({formatCurrency(pricing.recommendedPrice, { compact: true })})</Button>
                <Button size="small" variant="outlined" disabled={cogsInput.sellingPrice === cogsResult.recommendedPriceRounded || cogsResult.recommendedPriceRounded <= 0} onClick={() => update({ sellingPrice: cogsResult.recommendedPriceRounded })}>Target-margin price ({formatCurrency(cogsResult.recommendedPriceRounded, { compact: true })})</Button>
              </Stack>
            </Box>

            <Box sx={{ mt: 1.5, pt: 1.25, borderTop: '1px dashed', borderColor: 'divider' }}>
              <Typography variant="body2" fontWeight={750} sx={{ mb: 0.4 }}>Why this price?</Typography>
              <Typography variant="body2" color="text.secondary">{pricing.rationale}</Typography>
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.1 }}>{pricing.competitorBandNote}</Typography>
            {pricing.bundleIdeas.length > 0 ? (
              <Box sx={{ mt: 1.25 }}>
                <Typography variant="caption" fontWeight={800} textTransform="uppercase" letterSpacing="0.07em" color="text.secondary" sx={{ display: 'block', mb: 0.6 }}>Bundle & upsell ideas</Typography>
                <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap>
                  {pricing.bundleIdeas.map((idea, index) => <Chip key={index} size="small" label={idea} sx={{ bgcolor: '#F4EDDD', color: 'text.secondary', height: 'auto', py: 0.4, '& .MuiChip-label': { whiteSpace: 'normal' } }} />)}
                </Stack>
              </Box>
            ) : null}
          </Card>

          <Card sx={{ p: 2.5 }}>
            <Typography variant="h6">Price ladder</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>Prices at different target margins after platform fees.</Typography>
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
                      <TableRow key={row.marginPct} sx={active ? { bgcolor: 'rgba(228,239,231,0.55)' } : undefined}>
                        <TableCell><strong>{row.marginPct}%</strong> {active ? <Chip size="small" color="success" label="Active" sx={{ ml: 0.5, height: 20, fontSize: '0.65rem' }} /> : null}</TableCell>
                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{formatCurrency(row.price)}</TableCell>
                        <TableCell align="right" sx={{ color: row.profitPerPortion < 0 ? 'error.main' : undefined, whiteSpace: 'nowrap' }}>{formatCurrency(row.profitPerPortion)}</TableCell>
                        <TableCell align="right"><Button size="small" disabled={cogsInput.sellingPrice === row.price} onClick={() => update({ sellingPrice: row.price })}>Use</Button></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.1 }}>
              Prices round up (IDR 500 below IDR 50K, IDR 1,000 above). Cost profile: ingredients {formatCurrency(cogsResult.ingredientCostPerPortion)}, wastage {formatCurrency(cogsResult.wastageCostPerPortion)}, packaging {formatCurrency(cogsInput.packagingCostPerPortion)}, labor {formatCurrency(cogsInput.laborCostPerPortion)}, utilities {formatCurrency(cogsInput.utilityCostPerPortion)}, overhead {formatCurrency(cogsInput.overheadCostPerPortion)}.
            </Typography>
          </Card>

          <Card sx={{ p: 2.5, bgcolor: 'rgba(251,246,234,0.8)' }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.4 }}>
              <InfoOutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
              <Typography variant="h6">Draft notes & assumptions</Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary">{cogs.draftNotes || 'Cost draft from the category template.'}</Typography>
            {cogs.draftAssumptions.length > 0 ? (
              <Box component="ul" sx={{ m: 0, mt: 1, pl: 2.25, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                {cogs.draftAssumptions.map((assumption, index) => <li key={index}><Typography variant="caption" color="text.secondary">{assumption}</Typography></li>)}
              </Box>
            ) : null}
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
              All ingredient prices are Bandung market estimates and vary by supplier. Verify 2–3 real prices before fixing the final price.
            </Typography>
          </Card>
        </Stack>
      </Box>

      <Card sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.4 }}>
          <PaymentsOutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
          <Typography variant="h6">Monthly profit projection</Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.75 }}>After COGS, platform fees, and all monthly fixed costs.</Typography>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(3, minmax(0, 1fr))' }, gap: 1.5, mb: 2 }}>
          {[
            { label: 'Break-even volume', value: cogsResult.breakEvenUnitsPerMonth !== null ? `${formatNumber(Math.ceil(cogsResult.breakEvenUnitsPerMonth))} portions/month` : '—', sub: cogsResult.breakEvenUnitsPerDay !== null ? `≈ ${Math.ceil(cogsResult.breakEvenUnitsPerDay)} portions/day` : 'contribution margin ≤ 0' },
            { label: 'Break-even revenue', value: cogsResult.breakEvenRevenueMonthly !== null ? formatCurrency(cogsResult.breakEvenRevenueMonthly) : '—', sub: 'per month at the active price' },
            { label: 'Contribution margin', value: formatCurrency(cogsResult.contributionMarginPerPortion), sub: 'per portion, before fixed costs' },
          ].map((item) => (
            <Box key={item.label} sx={{ p: 1.5, borderRadius: 3, bgcolor: '#FBF6EA', border: '1px solid', borderColor: 'divider' }}>
              <Typography variant="caption" fontWeight={750} textTransform="uppercase" letterSpacing="0.05em" color="text.secondary">{item.label}</Typography>
              <Typography sx={{ fontFamily: "'Fraunces Variable', Georgia, serif", fontSize: '1.3rem', fontWeight: 600, mt: 0.3, lineHeight: 1.2 }}>{item.value}</Typography>
              <Typography variant="caption" color="text.secondary">{item.sub}</Typography>
            </Box>
          ))}
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.9, mb: 2 }}>
          {cogsResult.scenarios.map((scenario) => (
            <Stack key={scenario.key} direction="row" spacing={1.25} alignItems="center">
              <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ width: 82, flex: 'none' }}>{scenario.label}</Typography>
              <Box sx={{ flex: 1, height: 9, borderRadius: 99, bgcolor: '#F4EDDD', overflow: 'hidden' }}>
                <Box sx={{ height: '100%', borderRadius: 99, width: `${Math.max(3, (Math.abs(scenario.profitMonthly) / maxAbsProfit) * 100)}%`, background: scenario.profitMonthly >= 0 ? 'linear-gradient(90deg, #2F8062, #15503B)' : 'linear-gradient(90deg, #D86A54, #B23A2B)' }} />
              </Box>
              <Typography variant="caption" fontWeight={750} sx={{ width: 82, textAlign: 'right', flex: 'none', color: scenario.profitMonthly < 0 ? 'error.main' : 'text.primary' }}>
                {formatCurrency(scenario.profitMonthly, { compact: true })}
              </Typography>
            </Stack>
          ))}
        </Box>

        <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
          <Table size="small" sx={{ minWidth: 700 }}>
            <TableHead>
              <TableRow>
                <TableCell>Scenario</TableCell>
                <TableCell align="right">Portions/day</TableCell>
                <TableCell align="right">Revenue/month</TableCell>
                <TableCell align="right">COGS + fees</TableCell>
                <TableCell align="right">Fixed costs</TableCell>
                <TableCell align="right">Net profit</TableCell>
                <TableCell align="right">Margin</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {cogsResult.scenarios.map((scenario) => (
                <TableRow key={scenario.key} sx={scenario.key === 'base' ? { bgcolor: 'rgba(228,239,231,0.5)' } : undefined}>
                  <TableCell><Typography variant="body2" fontWeight={750}>{scenario.label}</Typography><Typography variant="caption" color="text.secondary">{formatNumber(scenario.unitsPerMonth)} portions/mo</Typography></TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{scenario.unitsPerDay}</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{formatCurrency(scenario.revenueMonthly, { compact: true })}</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{formatCurrency(scenario.cogsMonthly + scenario.feesMonthly, { compact: true })}</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{formatCurrency(scenario.fixedMonthly, { compact: true })}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 750, whiteSpace: 'nowrap', color: scenario.profitMonthly < 0 ? 'error.main' : 'success.main' }}>{formatCurrency(scenario.profitMonthly, { compact: true })}</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap', color: scenario.netMarginPct < 0 ? 'error.main' : undefined }}>{formatPercent(scenario.netMarginPct)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
          Break-even = monthly fixed costs {formatCurrency(cogsResult.fixedCostsMonthlyTotal, { compact: true })} ÷ contribution margin {formatCurrency(cogsResult.contributionMarginPerPortion)}/portion. Annual profit in the realistic scenario: <strong>{baseScenario ? formatCurrency(baseScenario.profitYearly, { compact: true }) : '—'}</strong>.
        </Typography>
      </Card>
    </Box>
  );
}
