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
import { formatNumber, formatPercent } from '~/shared/format';
import { tierColor } from '~/web/features/reports/components/tabs/locations/tierColor';

interface DistrictRankingTableProps {
  location: LocationResult;
  selectedId: string;
  onSelect: (id: string) => void;
}

export function DistrictRankingTable({ location, selectedId, onSelect }: DistrictRankingTableProps) {
  return (
    <Card sx={{ p: 2.5 }}>
      <Stack
        direction="row"
        useFlexGap
        sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5, flexWrap: 'wrap', mb: 1.5 }}
      >
        <Box>
          <Typography variant="h6">Full ranking of 30 districts</Typography>
          <Typography variant="body2" color="text.secondary">
            Click a row to inspect its components, hotspots, and watch-outs. Higher score = better fit to test first.
          </Typography>
        </Box>
        <Stack direction="row" spacing={0.6} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <Chip size="small" color="success" label="Top priority" />
          <Chip size="small" color="warning" label="Strong candidate" />
          <Chip size="small" color="info" label="Worth considering" />
          <Chip size="small" label="Secondary" />
        </Stack>
      </Stack>
      <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
        <Table size="small" sx={{ minWidth: 980 }}>
          <TableHead>
            <TableRow>
              <TableCell>#</TableCell>
              <TableCell>District</TableCell>
              <TableCell>Score</TableCell>
              <TableCell>Tier</TableCell>
              <TableCell align="right">Population 2024</TableCell>
              <TableCell align="right">Growth</TableCell>
              <TableCell align="right">Traffic</TableCell>
              <TableCell align="right">Food density</TableCell>
              <TableCell align="right">Rent</TableCell>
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
                    <Typography variant="caption" color="text.secondary">
                      {row.character}
                    </Typography>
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
                            bgcolor: row.rank <= 3 ? 'primary.main' : 'warning.main',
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
                  <TableCell align="right">{formatNumber(row.population2024)}</TableCell>
                  <TableCell align="right">{formatPercent(row.growthPct, 2)}</TableCell>
                  <TableCell align="right">{row.raw.commercialIndex}</TableCell>
                  <TableCell align="right">{row.raw.foodDensity}</TableCell>
                  <TableCell align="right">{row.raw.rentIndex}</TableCell>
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
        Traffic, culinary density, and rent are editorial indices from 0–100 (not rupiah or official statistics). Population and
        growth come from BPS Bandung City (2024).
      </Typography>
    </Card>
  );
}
