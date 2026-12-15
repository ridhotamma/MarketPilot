import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { Accordion, AccordionDetails, AccordionSummary, Box, LinearProgress, Stack, Typography } from '@mui/material';
import type { LocationResult } from '~/shared/types';
import { clamp } from '~/shared/format';
import { COMPONENT_LABELS } from '~/shared/location';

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
          Each district receives 0–100 scores on eight components. The final score is the weighted sum of those components, with
          weights adapting to your selected sales channels and starting budget (smaller budgets increase the weight of rent
          affordability).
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
                  bgcolor: 'rgba(36,158,220,0.12)',
                  '& .MuiLinearProgress-bar': { borderRadius: 99 },
                }}
              />
            </Box>
          ))}
        </Box>
        <Box component="ul" sx={{ m: 0, pl: 2.25, display: 'flex', flexDirection: 'column', gap: 0.6 }}>
          {location.dataNotes.map((note, index) => (
            <li key={index}>
              <Typography variant="body2" color="text.secondary">
                {note}
              </Typography>
            </li>
          ))}
          <li>
            <Typography variant="body2" color="text.secondary">
              Top three districts are always marked Top priority; remaining tiers use thresholds: ≥68 top priority, ≥58 strong
              candidate, ≥50 worth considering, otherwise secondary.
            </Typography>
          </li>
          <li>
            <Typography variant="body2" color="text.secondary">
              This score is a decision aid, not a guarantee. Always validate foot traffic, rent, and competitors on site before
              signing a lease.
            </Typography>
          </li>
        </Box>
      </AccordionDetails>
    </Accordion>
  );
}
