import { Box, Button, Card, Chip, Stack, Typography } from '@mui/material';
import type { AnalysisReport, CategoryOption, CostModelInput, EconomicsResult } from '~/shared/types';
import { formatAmount } from '~/shared/format';
import { NumberInput } from '~/web/components/ui/NumberInput';
import { PriceBandBar } from '~/web/features/reports/components/tabs/pricing/PriceBandBar';

interface PriceRecommendationCardProps {
  pricing: AnalysisReport['pricing'];
  costModelInput: CostModelInput;
  costModelResult: EconomicsResult;
  categoryConfig?: CategoryOption;
  onChange: (next: CostModelInput) => void;
}

export function PriceRecommendationCard({
  pricing,
  costModelInput,
  costModelResult,
  categoryConfig,
  onChange,
}: PriceRecommendationCardProps) {
  const update = (patch: Partial<CostModelInput>) => onChange({ ...costModelInput, ...patch });
  return (
    <Card sx={{ p: 2.5, borderColor: 'rgba(36,158,220,0.4)', background: 'linear-gradient(170deg, #ffffff, #f6f9fa)' }}>
      <Stack
        direction="row"
        useFlexGap
        sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5, flexWrap: 'wrap', mb: 0.75 }}
      >
        <Box>
          <Typography variant="h6">Price recommendation</Typography>
          <Typography variant="body2" color="text.secondary">
            {pricing.strategy}
          </Typography>
        </Box>
        <Chip size="small" color="success" label={`Target margin ${Math.round(costModelInput.targetMarginPct)}%`} />
      </Stack>
      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'baseline' }}>
        <Typography
          sx={{
            fontFamily: "'Figtree Variable', Figtree, sans-serif",
            fontSize: { xs: '2.3rem', md: '2.7rem' },
            fontWeight: 800,
            letterSpacing: '-0.025em',
            color: '#11567f',
            lineHeight: 1,
          }}
        >
          {formatAmount(pricing.recommendedPrice)}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          / unit
        </Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
        Standard market band: <strong>{formatAmount(pricing.priceMin)}</strong> –{' '}
        <strong>{formatAmount(pricing.priceMax)}</strong>
        {pricing.psychologicalPrice && pricing.psychologicalPrice !== pricing.recommendedPrice
          ? ` · psychological price ${formatAmount(pricing.psychologicalPrice)}`
          : ''}
      </Typography>
      <PriceBandBar band={categoryConfig?.priceBand} price={costModelInput.sellingPrice} recommended={pricing.recommendedPrice} />

      <Box
        sx={{ p: 1.5, borderRadius: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'rgba(255,255,255,0.7)', mt: 1.25 }}
      >
        <NumberInput
          label="Active selling price"
          value={costModelInput.sellingPrice}
          onChange={(value) => update({ sellingPrice: value })}
        />
        <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', mt: 1 }}>
          <Button
            size="small"
            variant="outlined"
            disabled={costModelInput.sellingPrice === pricing.recommendedPrice}
            onClick={() => update({ sellingPrice: pricing.recommendedPrice })}
          >
            Use report price ({formatAmount(pricing.recommendedPrice, { compact: true })})
          </Button>
          <Button
            size="small"
            variant="outlined"
            disabled={
              costModelInput.sellingPrice === costModelResult.recommendedPriceRounded ||
              costModelResult.recommendedPriceRounded <= 0
            }
            onClick={() => update({ sellingPrice: costModelResult.recommendedPriceRounded })}
          >
            Target-margin price ({formatAmount(costModelResult.recommendedPriceRounded, { compact: true })})
          </Button>
        </Stack>
      </Box>

      <Box sx={{ mt: 1.5, pt: 1.25, borderTop: '1px dashed', borderColor: 'divider' }}>
        <Typography variant="body2" sx={{ fontWeight: 750, mb: 0.4 }}>
          Why this price?
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {pricing.rationale}
        </Typography>
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.1 }}>
        {pricing.competitorBandNote}
      </Typography>
      {pricing.bundleIdeas.length > 0 ? (
        <Box sx={{ mt: 1.25 }}>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', mb: 0.6 }}
          >
            Offer & upsell ideas
          </Typography>
          <Stack direction="row" spacing={0.6} useFlexGap sx={{ flexWrap: 'wrap' }}>
            {pricing.bundleIdeas.map((idea, index) => (
              <Chip
                key={index}
                size="small"
                label={idea}
                sx={{
                  bgcolor: '#ecf1f5',
                  color: 'text.secondary',
                  height: 'auto',
                  py: 0.4,
                  '& .MuiChip-label': { whiteSpace: 'normal' },
                }}
              />
            ))}
          </Stack>
        </Box>
      ) : null}
    </Card>
  );
}
