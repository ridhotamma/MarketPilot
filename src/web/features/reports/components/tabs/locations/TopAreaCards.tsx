import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { Box, Card, Chip, Stack, Typography } from '@mui/material';
import type { LocationResult } from '~/shared/types';
import { tierColor } from '~/web/features/reports/components/tabs/locations/tierColor';

export function TopAreaCards({ location }: { location: LocationResult }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
      {location.top.map((row, index) => {
        const pick = location.aiPicks?.find((item) => item.matchedAreaId === row.id);
        const microLocations = pick?.suggestedMicroLocations?.length
          ? pick.suggestedMicroLocations
          : row.raw.displayName
            ? [row.raw.displayName]
            : [];
        const watchouts = pick?.watchouts?.length ? pick.watchouts : row.watchouts;
        return (
          <Card
            key={row.id}
            sx={{
              p: 2.25,
              display: 'flex',
              flexDirection: 'column',
              gap: 1.1,
              borderColor: index === 0 ? 'rgba(36,158,220,0.45)' : 'divider',
              background: index === 0 ? 'linear-gradient(170deg, #ffffff, #eef7fc)' : undefined,
              boxShadow: index === 0 ? '0 20px 44px -30px rgba(4,33,48,0.16)' : undefined,
            }}
          >
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color: 'secondary.dark' }}>
                <FlagOutlinedIcon sx={{ fontSize: 16 }} />
                <Typography sx={{ fontFamily: "'Figtree Variable', Figtree, sans-serif", fontWeight: 800, fontSize: '0.98rem' }}>
                  #{row.rank}
                </Typography>
              </Stack>
              <Chip size="small" color={tierColor(row.tier)} label={row.tier} />
            </Stack>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-end', gap: 1 }}>
              <Typography variant="h4" sx={{ fontSize: '1.55rem', lineHeight: 1.1 }}>
                {row.name}
              </Typography>
              <Stack direction="row" spacing={0.3} sx={{ alignItems: 'baseline', flex: 'none' }}>
                <Typography
                  sx={{
                    fontFamily: "'Figtree Variable', Figtree, sans-serif",
                    fontSize: '2rem',
                    fontWeight: 800,
                    color: 'primary.main',
                    lineHeight: 1,
                    letterSpacing: '-0.03em',
                  }}
                >
                  {row.score}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                  /100
                </Typography>
              </Stack>
            </Stack>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
              <Chip
                size="small"
                color={row.raw.source === 'osm' ? 'primary' : 'default'}
                label={row.raw.source === 'osm' ? 'OSM observation' : 'Neutral baseline'}
                sx={{
                  bgcolor: row.raw.source === 'osm' ? undefined : '#ecf1f5',
                  color: row.raw.source === 'osm' ? undefined : 'text.secondary',
                }}
              />
              {row.raw.source === 'osm' ? (
                <Chip
                  size="small"
                  label={`${row.raw.activityCount ?? 0} activity · ${row.raw.transitCount ?? 0} transit`}
                  sx={{ bgcolor: '#ecf1f5', color: 'text.secondary' }}
                />
              ) : null}
            </Stack>
            <Typography variant="body2" color="text.secondary">
              {row.rationale}
            </Typography>
            {pick?.reason && pick.reason !== row.rationale ? (
              <Box sx={{ p: 1.25, borderRadius: 2.5, bgcolor: '#f6f9fa', border: '1px solid rgba(36,158,220,0.22)' }}>
                <Typography
                  variant="caption"
                  color="secondary.dark"
                  sx={{
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.07em',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5,
                  }}
                >
                  <AutoAwesomeRoundedIcon sx={{ fontSize: 13 }} /> AI note
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
                  {pick.reason}
                </Typography>
              </Box>
            ) : null}
            {microLocations.length > 0 ? (
              <Box sx={{ mt: 'auto' }}>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', mb: 0.6 }}
                >
                  Suggested micro-locations
                </Typography>
                <Stack direction="row" spacing={0.6} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  {microLocations.map((place, i) => (
                    <Chip
                      key={i}
                      size="small"
                      icon={<PlaceOutlinedIcon sx={{ fontSize: 13 }} />}
                      label={place}
                      color="primary"
                      variant="outlined"
                      sx={{ fontSize: '0.7rem' }}
                    />
                  ))}
                </Stack>
              </Box>
            ) : null}
            <Box>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', mb: 0.5 }}
              >
                Watch-outs
              </Typography>
              <Stack spacing={0.5}>
                {watchouts.slice(0, 3).map((watchout, i) => (
                  <Stack key={i} direction="row" spacing={0.6} sx={{ alignItems: 'flex-start' }}>
                    <WarningAmberRoundedIcon sx={{ fontSize: 14, color: 'warning.main', mt: 0.2 }} />
                    <Typography variant="caption" color="text.secondary">
                      {watchout}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </Box>
          </Card>
        );
      })}
    </Box>
  );
}
