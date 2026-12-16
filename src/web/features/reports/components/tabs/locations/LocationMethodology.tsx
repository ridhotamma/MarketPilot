import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { Accordion, AccordionDetails, AccordionSummary, Box, LinearProgress, Stack, Typography } from '@mui/material';
import type { LocationResult } from '~/shared/types';
import { clamp } from '~/shared/format';
import { COMPONENT_LABELS } from '~/shared/location';
import { BulletList } from '~/web/components/ui/BulletList';

export function LocationMethodology({ location }: { location: LocationResult }) {
  return (
    <Accordion>
      <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />} sx={{ px: 2.25 }}>
        <Typography variant="body2" sx={{ fontWeight: 750 }}>
          Scoring methodology, weights, and data notes
        </Typography>
      </AccordionSummary>
      <AccordionDetails sx={{ px: 2.5, pt: 0 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Each candidate area receives 0–100 scores on four components. The final score is the weighted sum of those components,
          with weights adapting to your selected sales channels and starting budget (smaller budgets put more emphasis on easy
          access). Live component scores are relative to the listed candidate areas; areas without live data use a neutral 50/100
          baseline.
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
            gap: 1.25,
            mb: 2,
          }}
        >
          {(Object.keys(location.weights) as (keyof typeof location.weights)[]).map((key) => (
            <Box key={key}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'capitalize' }}>
                  {COMPONENT_LABELS[key]}
                </Typography>
                <Typography variant="caption" sx={{ fontWeight: 750 }}>
                  {Math.round(location.weights[key] * 1000) / 10}%
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={clamp(location.weights[key] * 250, 0, 100)}
                sx={{
                  height: 6,
                  borderRadius: 99,
                  mt: 0.4,
                  bgcolor: 'rgba(0,117,222,0.12)',
                  '& .MuiLinearProgress-bar': { borderRadius: 99 },
                }}
              />
            </Box>
          ))}
        </Box>
        <BulletList
          items={[
            ...location.dataNotes,
            'Tiers use score thresholds: ≥70 Top pick, ≥60 Strong option, ≥50 Worth exploring, otherwise Backup. The top three areas are highlighted in the cards above.',
            'This score is a decision aid, not a guarantee. Validate foot traffic, rent, access, and local regulations on site before signing a lease.',
          ]}
        />
      </AccordionDetails>
    </Accordion>
  );
}
