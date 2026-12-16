import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import {
  Box,
  Card,
  Chip,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import type { LocationResult } from '~/shared/types';
import { tierColor } from '~/web/features/reports/components/tabs/locations/tierColor';

interface AreaRankingTableProps {
  location: LocationResult;
  selectedId: string;
  onSelect: (id: string) => void;
}

export function AreaRankingTable({ location, selectedId, onSelect }: AreaRankingTableProps) {
  return (
    <Card sx={{ p: 2.5 }}>
      <Stack
        direction="row"
        useFlexGap
        sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5, flexWrap: 'wrap', mb: 1.5 }}
      >
        <Box>
          <Typography variant="h6">Full ranking of {location.rows.length} candidate areas</Typography>
          <Typography variant="body2" color="text.secondary">
            Click a row to inspect its components, observation data, and watch-outs. Higher score = better fit to test first.
          </Typography>
        </Box>
        <Stack direction="row" spacing={0.6} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <Chip size="small" color="success" label="Top pick" />
          <Chip size="small" color="warning" label="Strong option" />
          <Chip size="small" color="info" label="Worth exploring" />
          <Chip size="small" label="Backup" />
        </Stack>
      </Stack>
      <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
        <Table size="small" sx={{ minWidth: 760 }}>
          <TableHead>
            <TableRow>
              <TableCell>#</TableCell>
              <TableCell>Area</TableCell>
              <TableCell>Score</TableCell>
              <TableCell>Tier</TableCell>
              <TableCell align="right">Activity POIs</TableCell>
              <TableCell align="right">Transit POIs</TableCell>
              <TableCell>Data</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {location.rows.map((row) => {
              const active = row.id === selectedId;
              return (
                <TableRow
                  key={row.id}
                  hover
                  onClick={() => onSelect(row.id)}
                  sx={{ cursor: 'pointer', bgcolor: active ? '#eef7fc !important' : undefined }}
                >
                  <TableCell
                    sx={{
                      fontFamily: "'Figtree Variable', Figtree, sans-serif",
                      fontWeight: 800,
                      color: active ? 'primary.main' : 'text.secondary',
                      fontSize: '0.95rem',
                    }}
                  >
                    {row.rank}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 750 }}>
                      {row.name}
                    </Typography>
                    {row.raw.displayName && row.raw.displayName !== row.name ? (
                      <Typography variant="caption" color="text.secondary">
                        {row.raw.displayName}
                      </Typography>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <LinearProgress
                        variant="determinate"
                        value={row.score}
                        sx={{
                          width: 62,
                          height: 6,
                          borderRadius: 99,
                          bgcolor: 'rgba(36,158,220,0.12)',
                          '& .MuiLinearProgress-bar': {
                            borderRadius: 99,
                            bgcolor: row.tier === 'Top pick' ? 'primary.main' : 'warning.main',
                          },
                        }}
                      />
                      <Typography variant="body2" sx={{ fontWeight: 750 }}>
                        {row.score}
                      </Typography>
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Chip size="small" color={tierColor(row.tier)} label={row.tier} sx={{ fontSize: '0.68rem', height: 22 }} />
                  </TableCell>
                  <TableCell align="right">{row.raw.source === 'osm' ? (row.raw.activityCount ?? 0) : '—'}</TableCell>
                  <TableCell align="right">{row.raw.source === 'osm' ? (row.raw.transitCount ?? 0) : '—'}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      variant="outlined"
                      color={row.raw.source === 'osm' ? 'primary' : 'default'}
                      label={row.raw.source === 'osm' ? 'OSM' : 'Baseline'}
                      sx={{ height: 21, fontSize: '0.64rem' }}
                    />
                  </TableCell>
                  <TableCell>
                    <ExpandMoreRoundedIcon
                      sx={{
                        fontSize: 18,
                        color: active ? 'primary.main' : 'text.disabled',
                        transform: active ? 'rotate(180deg)' : 'none',
                        transition: 'transform 150ms ease',
                      }}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
        Activity POIs cover shops, amenities, offices, leisure, and tourism; transit POIs cover public transport, bus stops, and
        rail stations inside the sampled radius. Areas without live data show a neutral baseline.
      </Typography>
    </Card>
  );
}
