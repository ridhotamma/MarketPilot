import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { Box, Card, Chip, LinearProgress, Stack, Typography } from '@mui/material';
import type { AreaScore, LocationResult } from '~/shared/types';
import { COMPONENT_LABELS, COMPONENT_ORDER } from '~/shared/location';
import { tierColor } from '~/web/features/reports/components/tabs/locations/tierColor';

interface AreaDetailProps {
  selected: AreaScore;
  location: LocationResult;
}

export function AreaDetail({ selected, location }: AreaDetailProps) {
  const raw = selected.raw;
  const facts = [
    { label: 'Data source', value: raw.source === 'osm' ? 'OpenStreetMap' : 'Neutral baseline' },
    { label: 'Activity POIs', value: raw.source === 'osm' ? String(raw.activityCount ?? 0) : '—' },
    { label: 'Transit POIs', value: raw.source === 'osm' ? String(raw.transitCount ?? 0) : '—' },
    {
      label: 'Coordinates',
      value:
        typeof raw.latitude === 'number' && typeof raw.longitude === 'number'
          ? `${raw.latitude.toFixed(4)}, ${raw.longitude.toFixed(4)}`
          : '—',
    },
  ];

  return (
    <Card sx={{ p: 2.5, borderColor: 'rgba(36,158,220,0.35)', background: 'linear-gradient(160deg, #ffffff, #f6f9fa)' }}>
      <Stack
        direction="row"
        useFlexGap
        sx={{
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 2,
          flexWrap: 'wrap',
          pb: 1.75,
          mb: 1.75,
          borderBottom: '1px dashed',
          borderColor: 'divider',
        }}
      >
        <Box sx={{ maxWidth: 760 }}>
          <Typography variant="overline" color="secondary.dark">
            Area details
          </Typography>
          <Typography variant="h4" sx={{ fontSize: { xs: '1.5rem', md: '1.85rem' }, mt: 0.2 }}>
            #{selected.rank} {selected.name}
          </Typography>
          {raw.displayName && raw.displayName !== selected.name ? (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.2 }}>
              Mapped as: {raw.displayName}
            </Typography>
          ) : null}
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.6 }}>
            {selected.rationale}
          </Typography>
        </Box>
        <Stack spacing={0.4} sx={{ alignItems: { xs: 'flex-start', sm: 'flex-end' } }}>
          <Typography
            sx={{
              fontFamily: "'Figtree Variable', Figtree, sans-serif",
              fontSize: '2.5rem',
              fontWeight: 800,
              color: 'primary.main',
              lineHeight: 1,
              letterSpacing: '-0.03em',
            }}
          >
            {selected.score}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            total score
          </Typography>
          <Chip size="small" color={tierColor(selected.tier)} label={selected.tier} />
        </Stack>
      </Stack>

      <Box
        sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.05fr) minmax(0, 0.95fr)' }, gap: 3 }}
      >
        <Box>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', mb: 1.25 }}
          >
            Score components & weights
          </Typography>
          <Stack spacing={1.25}>
            {COMPONENT_ORDER.map((key) => {
              const value = selected.components[key];
              const weight = location.weights[key];
              return (
                <Box key={key}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 0.4 }}>
                    <Typography variant="body2" color="text.primary" sx={{ fontWeight: 650, textTransform: 'capitalize' }}>
                      {COMPONENT_LABELS[key]}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 750 }}>
                      {Math.round(value * 10) / 10}
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={Math.max(0, Math.min(100, value))}
                    sx={{
                      height: 7,
                      borderRadius: 99,
                      bgcolor: 'rgba(36,158,220,0.12)',
                      '& .MuiLinearProgress-bar': {
                        borderRadius: 99,
                        bgcolor: value >= 65 ? 'primary.main' : value >= 50 ? 'warning.main' : 'secondary.main',
                      },
                    }}
                  />
                  <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 0.3 }}>
                    <Typography variant="caption" color="text.secondary">
                      weight {Math.round(weight * 1000) / 10}%
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      contribution {(value * weight).toFixed(1)} pts
                    </Typography>
                  </Stack>
                </Box>
              );
            })}
          </Stack>
        </Box>

        <Box>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', mb: 0.75 }}
          >
            Observation data
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.9, mb: 2 }}>
            {facts.map((item) => (
              <Box
                key={item.label}
                sx={{ p: 1.1, borderRadius: 2.5, border: '1px solid', borderColor: 'divider', bgcolor: '#ffffff' }}
              >
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontWeight: 650, display: 'block', fontSize: '0.68rem' }}
                >
                  {item.label}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 750, overflowWrap: 'anywhere' }}>
                  {item.value}
                </Typography>
              </Box>
            ))}
          </Box>

          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', mb: 0.75 }}
          >
            Strengths
          </Typography>
          <Stack spacing={0.7} sx={{ mb: 2 }}>
            {selected.strengths.map((strength, index) => (
              <Stack key={index} direction="row" spacing={0.75} sx={{ alignItems: 'flex-start' }}>
                <CheckCircleRoundedIcon sx={{ fontSize: 16, color: 'success.main', mt: 0.2 }} />
                <Typography variant="body2">{strength}</Typography>
              </Stack>
            ))}
          </Stack>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', mb: 0.75 }}
          >
            Watch-outs & caveats
          </Typography>
          <Stack spacing={0.6}>
            {selected.watchouts.map((watchout, index) => (
              <Stack key={index} direction="row" spacing={0.75} sx={{ alignItems: 'flex-start' }}>
                <WarningAmberRoundedIcon sx={{ fontSize: 15, color: 'warning.main', mt: 0.25 }} />
                <Typography variant="body2" color="text.secondary">
                  {watchout}
                </Typography>
              </Stack>
            ))}
          </Stack>
          {selected.raw.displayName ? (
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mt: 1.5 }}>
              <PlaceOutlinedIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
              <Typography variant="caption" color="text.secondary">
                Geocoded observation: {selected.raw.displayName}
              </Typography>
            </Stack>
          ) : null}
        </Box>
      </Box>
    </Card>
  );
}
