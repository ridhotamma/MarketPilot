import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import { Box, Card, Chip, Stack, Typography } from '@mui/material';
import type { LocationAiPick, LocationResult } from '~/shared/types';
import { tierColor } from '~/web/features/reports/components/tabs/locations/tierColor';

interface AdditionalPicksProps {
  location: LocationResult;
  picks: LocationAiPick[];
}

export function AdditionalPicks({ location, picks }: AdditionalPicksProps) {
  if (picks.length === 0) return null;
  return (
    <Card sx={{ p: 3 }}>
      <Typography variant="h6">Additional AI picks</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.75 }}>
        Areas suggested by AI beyond the engine&apos;s top results. Engine scores stay authoritative; AI notes are qualitative.
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 1.75 }}>
        {picks.map((pick) => {
          const row = location.rows.find((item) => item.id === pick.matchedAreaId);
          return (
            <Box key={pick.name} sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
                <Typography variant="h5" component="h3" sx={{ fontSize: '1.15rem' }}>
                  {pick.name}
                </Typography>
                {row ? (
                  <Chip size="small" variant="outlined" color={tierColor(row.tier)} label={`Score ${row.score} · #${row.rank}`} />
                ) : null}
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
                {pick.reason}
              </Typography>
              {pick.suggestedMicroLocations.length > 0 ? (
                <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  {pick.suggestedMicroLocations.map((place, i) => (
                    <Chip
                      key={i}
                      size="small"
                      variant="outlined"
                      icon={<PlaceOutlinedIcon sx={{ fontSize: 13 }} />}
                      label={place}
                    />
                  ))}
                </Stack>
              ) : null}
            </Box>
          );
        })}
      </Box>
    </Card>
  );
}
