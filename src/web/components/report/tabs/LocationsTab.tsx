import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Card,
  Chip,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import type { AnalysisReport, DistrictScore, LocationTier } from '~/shared/types';
import { clamp, formatNumber, formatPercent } from '~/shared/format';
import { COMPONENT_LABELS, COMPONENT_ORDER } from '~/shared/location';
import { SectionHeading } from '~/web/components/common/SectionHeading';
import { Stack, Typography } from '~/web/components/common/primitives';

function tierColor(tier: LocationTier): 'success' | 'warning' | 'info' | 'default' {
  if (tier === 'Top priority') return 'success';
  if (tier === 'Strong candidate') return 'warning';
  if (tier === 'Worth considering') return 'info';
  return 'default';
}

export function LocationsTab({ report }: { report: AnalysisReport }) {
  const { location } = report;
  const [selectedId, setSelectedId] = useState(location.top[0]?.id ?? location.rows[0]?.id ?? '');
  useEffect(() => {
    setSelectedId(location.top[0]?.id ?? location.rows[0]?.id ?? '');
  }, [report.id, location]);

  const topIds = useMemo(() => new Set(location.top.map((row) => row.id)), [location.top]);
  const extraPicks = (location.aiPicks ?? []).filter((pick) => pick.matchedDistrictId && !topIds.has(pick.matchedDistrictId));
  const selected: DistrictScore | undefined = location.rows.find((row) => row.id === selectedId) ?? location.rows[0];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.25 }}>
      <SectionHeading
        eyebrow="Strategic locations"
        title="Which districts make the most sense?"
        subtitle={`All 30 Bandung City districts are scored for a ${location.focusLabel.toLowerCase()} focus and your starting budget. Every component is shown so you can judge the ranking yourself.`}
        action={<Chip size="small" variant="outlined" color={location.osmStatus === 'live' ? 'success' : 'default'} icon={<PlaceOutlinedIcon sx={{ fontSize: 14 }} />} label={location.osmStatus === 'live' ? 'OpenStreetMap POIs live' : 'Editorial baseline (OSM unavailable)'} />}
      />

      <Card sx={{ p: 2.5, display: 'flex', gap: 1.75, alignItems: 'flex-start', background: 'linear-gradient(145deg, #FFFDF8, #FBF4E6)' }}>
        <Box sx={{ width: 40, height: 40, borderRadius: '12px', bgcolor: 'primary.light', color: '#fff', display: 'grid', placeItems: 'center', flex: 'none' }}><AutoAwesomeRoundedIcon sx={{ fontSize: 20 }} /></Box>
        <Box>
          <Typography variant="h6">Location strategy</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>{location.aiStrategyNote}</Typography>
          {location.channelFit ? <Typography variant="body2" color="text.secondary" sx={{ mt: 0.9, pt: 0.9, borderTop: '1px dashed', borderColor: 'divider' }}>{location.channelFit}</Typography> : null}
        </Box>
      </Card>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
        {location.top.map((row, index) => {
          const pick = location.aiPicks?.find((item) => item.matchedDistrictId === row.id);
          const microLocations = pick?.suggestedMicroLocations?.length ? pick.suggestedMicroLocations : row.hotspots;
          const watchouts = pick?.watchouts?.length ? pick.watchouts : row.watchouts;
          return (
            <Card key={row.id} sx={{ p: 2.25, display: 'flex', flexDirection: 'column', gap: 1.1, borderColor: index === 0 ? 'rgba(21,80,59,0.35)' : 'divider', background: index === 0 ? 'linear-gradient(170deg, #FFFEFB, #F2F7F0)' : undefined, boxShadow: index === 0 ? '0 20px 44px -30px rgba(12,43,33,0.45)' : undefined }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
                <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: 'secondary.dark' }}>
                  <FlagOutlinedIcon sx={{ fontSize: 16 }} />
                  <Typography sx={{ fontFamily: "'Fraunces Variable', Georgia, serif", fontWeight: 600, fontSize: '0.98rem' }}>#{row.rank}</Typography>
                </Stack>
                <Chip size="small" color={tierColor(row.tier)} label={row.tier} />
              </Stack>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-end" gap={1}>
                <Typography variant="h4" sx={{ fontSize: '1.55rem', lineHeight: 1.1 }}>{row.name}</Typography>
                <Stack direction="row" alignItems="baseline" spacing={0.3} sx={{ flex: 'none' }}>
                  <Typography sx={{ fontFamily: "'Fraunces Variable', Georgia, serif", fontSize: '2rem', fontWeight: 600, color: 'primary.main', lineHeight: 1, letterSpacing: '-0.03em' }}>{row.score}</Typography>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>/100</Typography>
                </Stack>
              </Stack>
              <Typography variant="body2" fontWeight={650} color="text.primary">{row.character}</Typography>
              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                <Chip size="small" icon={<GroupsOutlinedIcon sx={{ fontSize: 13 }} />} label={`${formatNumber(row.population2024)} residents`} sx={{ bgcolor: '#F4EDDD', color: 'text.secondary' }} />
                <Chip size="small" icon={<TrendingUpRoundedIcon sx={{ fontSize: 13 }} />} label={`+${formatPercent(row.growthPct, 2)}/yr`} sx={{ bgcolor: '#F4EDDD', color: 'text.secondary' }} />
              </Stack>
              <Typography variant="body2" color="text.secondary">{row.rationale}</Typography>
              {pick?.reason && pick.reason !== row.rationale ? (
                <Box sx={{ p: 1.25, borderRadius: 2.5, bgcolor: 'rgba(251,231,219,0.7)', border: '1px solid rgba(226,92,39,0.18)' }}>
                  <Typography variant="caption" fontWeight={800} textTransform="uppercase" letterSpacing="0.07em" color="secondary.dark" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><AutoAwesomeRoundedIcon sx={{ fontSize: 13 }} /> AI note</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>{pick.reason}</Typography>
                </Box>
              ) : null}
              <Box sx={{ mt: 'auto' }}>
                <Typography variant="caption" fontWeight={800} textTransform="uppercase" letterSpacing="0.07em" color="text.secondary" sx={{ display: 'block', mb: 0.6 }}>Suggested micro-locations</Typography>
                <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap>
                  {microLocations.map((place, i) => <Chip key={i} size="small" icon={<PlaceOutlinedIcon sx={{ fontSize: 13 }} />} label={place} color="primary" variant="outlined" sx={{ fontSize: '0.7rem' }} />)}
                </Stack>
              </Box>
              <Box>
                <Typography variant="caption" fontWeight={800} textTransform="uppercase" letterSpacing="0.07em" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Watch-outs</Typography>
                <Stack spacing={0.5}>
                  {watchouts.slice(0, 3).map((watchout, i) => (
                    <Stack key={i} direction="row" spacing={0.6} alignItems="flex-start">
                      <WarningAmberRoundedIcon sx={{ fontSize: 14, color: 'warning.main', mt: 0.2 }} />
                      <Typography variant="caption" color="text.secondary">{watchout}</Typography>
                    </Stack>
                  ))}
                </Stack>
              </Box>
            </Card>
          );
        })}
      </Box>

      {extraPicks.length > 0 ? (
        <Card sx={{ p: 2.5 }}>
          <Typography variant="h6">Additional AI picks</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Districts suggested by AI beyond the engine's top three. Engine scores stay authoritative; AI notes are qualitative.</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5 }}>
            {extraPicks.map((pick) => {
              const row = location.rows.find((item) => item.id === pick.matchedDistrictId);
              return (
                <Box key={pick.name} sx={{ p: 1.75, borderRadius: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'rgba(255,253,248,0.72)' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1} sx={{ mb: 0.6 }}>
                    <Typography variant="h4" sx={{ fontSize: '1.25rem' }}>{pick.name}</Typography>
                    {row ? <Chip size="small" color={tierColor(row.tier)} label={`Score ${row.score} · #${row.rank}`} /> : null}
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{pick.reason}</Typography>
                  <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap>
                    {pick.suggestedMicroLocations.map((place, i) => <Chip key={i} size="small" variant="outlined" icon={<PlaceOutlinedIcon sx={{ fontSize: 13 }} />} label={place} />)}
                  </Stack>
                </Box>
              );
            })}
          </Box>
        </Card>
      ) : null}

      <Card sx={{ p: 2.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1.5} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
          <Box>
            <Typography variant="h6">Full ranking of 30 districts</Typography>
            <Typography variant="body2" color="text.secondary">Click a row to inspect its components, hotspots, and watch-outs. Higher score = better fit to test first.</Typography>
          </Box>
          <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap>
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
                    onClick={() => setSelectedId(row.id)}
                    sx={{ cursor: 'pointer', bgcolor: active ? 'rgba(228,239,231,0.6) !important' : undefined }}
                  >
                    <TableCell sx={{ fontFamily: "'Fraunces Variable', Georgia, serif", fontWeight: 600, color: active ? 'primary.main' : 'text.secondary', fontSize: '0.95rem' }}>{row.rank}</TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={750}>{row.name}</Typography>
                      <Typography variant="caption" color="text.secondary">{row.character}</Typography>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <LinearProgress variant="determinate" value={row.score} sx={{ width: 62, height: 6, borderRadius: 99, bgcolor: 'rgba(23,37,30,0.08)', '& .MuiLinearProgress-bar': { borderRadius: 99, bgcolor: row.rank <= 3 ? 'primary.main' : 'warning.main' } }} />
                        <Typography variant="body2" fontWeight={750}>{row.score}</Typography>
                      </Stack>
                    </TableCell>
                    <TableCell><Chip size="small" color={tierColor(row.tier)} label={row.tier} sx={{ fontSize: '0.68rem', height: 22 }} /></TableCell>
                    <TableCell align="right">{formatNumber(row.population2024)}</TableCell>
                    <TableCell align="right">{formatPercent(row.growthPct, 2)}</TableCell>
                    <TableCell align="right">{row.raw.commercialIndex}</TableCell>
                    <TableCell align="right">{row.raw.foodDensity}</TableCell>
                    <TableCell align="right">{row.raw.rentIndex}</TableCell>
                    <TableCell><ExpandMoreRoundedIcon sx={{ fontSize: 18, color: active ? 'primary.main' : 'text.disabled', transform: active ? 'rotate(180deg)' : 'none', transition: 'transform 150ms ease' }} /></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
          Traffic, culinary density, and rent are editorial indices from 0–100 (not rupiah or official statistics). Population and growth come from BPS Bandung City (2024).
        </Typography>
      </Card>

      {selected ? (
        <Card sx={{ p: 2.5, borderColor: 'rgba(21,80,59,0.25)', background: 'linear-gradient(160deg, #FFFEFB, #F6F8F1)' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={2} flexWrap="wrap" useFlexGap sx={{ pb: 1.75, mb: 1.75, borderBottom: '1px dashed', borderColor: 'divider' }}>
            <Box sx={{ maxWidth: 760 }}>
              <Typography variant="overline" color="secondary.dark">District details</Typography>
              <Typography variant="h4" sx={{ fontSize: { xs: '1.5rem', md: '1.85rem' }, mt: 0.2 }}>#{selected.rank} {selected.name}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.6 }}>{selected.character} — {selected.rationale}</Typography>
            </Box>
            <Stack alignItems={{ xs: 'flex-start', sm: 'flex-end' }} spacing={0.4}>
              <Typography sx={{ fontFamily: "'Fraunces Variable', Georgia, serif", fontSize: '2.5rem', fontWeight: 600, color: 'primary.main', lineHeight: 1, letterSpacing: '-0.03em' }}>{selected.score}</Typography>
              <Typography variant="caption" color="text.secondary">total score</Typography>
              <Chip size="small" color={tierColor(selected.tier)} label={selected.tier} />
            </Stack>
          </Stack>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.05fr) minmax(0, 0.95fr)' }, gap: 3 }}>
            <Box>
              <Typography variant="caption" fontWeight={800} textTransform="uppercase" letterSpacing="0.07em" color="text.secondary" sx={{ display: 'block', mb: 1.25 }}>Score components & weights</Typography>
              <Stack spacing={1.25}>
                {COMPONENT_ORDER.map((key) => {
                  const value = selected.components[key];
                  const weight = location.weights[key];
                  return (
                    <Box key={key}>
                      <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 0.4 }}>
                        <Typography variant="body2" color="text.primary" fontWeight={650} sx={{ textTransform: 'capitalize' }}>{COMPONENT_LABELS[key]}</Typography>
                        <Typography variant="body2" fontWeight={750}>{Math.round(value * 10) / 10}</Typography>
                      </Stack>
                      <LinearProgress variant="determinate" value={Math.max(0, Math.min(100, value))} sx={{ height: 7, borderRadius: 99, bgcolor: 'rgba(23,37,30,0.08)', '& .MuiLinearProgress-bar': { borderRadius: 99, bgcolor: value >= 65 ? 'primary.main' : value >= 50 ? 'warning.main' : 'secondary.main' } }} />
                      <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.3 }}>
                        <Typography variant="caption" color="text.secondary">weight {Math.round(weight * 1000) / 10}%</Typography>
                        <Typography variant="caption" color="text.secondary">contribution {(value * weight).toFixed(1)} pts</Typography>
                      </Stack>
                    </Box>
                  );
                })}
              </Stack>
            </Box>

            <Box>
              <Typography variant="caption" fontWeight={800} textTransform="uppercase" letterSpacing="0.07em" color="text.secondary" sx={{ display: 'block', mb: 0.75 }}>Hotspots & micro-locations</Typography>
              <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
                {selected.hotspots.map((hotspot, index) => <Chip key={index} size="small" color="primary" variant="outlined" icon={<PlaceOutlinedIcon sx={{ fontSize: 13 }} />} label={hotspot} />)}
              </Stack>
              <Typography variant="caption" fontWeight={800} textTransform="uppercase" letterSpacing="0.07em" color="text.secondary" sx={{ display: 'block', mb: 0.75 }}>Key strengths</Typography>
              <Stack spacing={0.7} sx={{ mb: 2 }}>
                {selected.strengths.map((strength, index) => (
                  <Stack key={index} direction="row" spacing={0.75} alignItems="flex-start">
                    <CheckCircleRoundedIcon sx={{ fontSize: 16, color: 'success.main', mt: 0.2 }} />
                    <Typography variant="body2">{strength}</Typography>
                  </Stack>
                ))}
              </Stack>
              <Typography variant="caption" fontWeight={800} textTransform="uppercase" letterSpacing="0.07em" color="text.secondary" sx={{ display: 'block', mb: 0.75 }}>Risks & notes</Typography>
              <Stack spacing={0.6} sx={{ mb: 2 }}>
                {selected.watchouts.map((watchout, index) => (
                  <Stack key={index} direction="row" spacing={0.75} alignItems="flex-start">
                    <WarningAmberRoundedIcon sx={{ fontSize: 15, color: 'warning.main', mt: 0.25 }} />
                    <Typography variant="body2" color="text.secondary">{watchout}</Typography>
                  </Stack>
                ))}
              </Stack>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.9 }}>
                {[
                  { label: 'Commercial index', value: `${selected.raw.commercialIndex}/100` },
                  { label: 'Rent index', value: `${selected.raw.rentIndex}/100` },
                  { label: 'Culinary density', value: `${selected.raw.foodDensity}/100` },
                  { label: 'Population 2024', value: formatNumber(selected.population2024) },
                ].map((item) => (
                  <Box key={item.label} sx={{ p: 1.1, borderRadius: 2.5, border: '1px solid', borderColor: 'divider', bgcolor: 'rgba(255,253,248,0.7)' }}>
                    <Typography variant="caption" color="text.secondary" fontWeight={650} sx={{ display: 'block', fontSize: '0.68rem' }}>{item.label}</Typography>
                    <Typography variant="body2" fontWeight={750}>{item.value}</Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          </Box>
        </Card>
      ) : null}

      <Accordion>
        <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />} sx={{ px: 2.25 }}>
          <Typography variant="body2" fontWeight={750}>Scoring methodology, weights, and data notes</Typography>
        </AccordionSummary>
        <AccordionDetails sx={{ px: 2.5, pt: 0 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Each district receives 0–100 scores on eight components. The final score is the weighted sum of those components, with weights adapting to your selected sales channels and starting budget (smaller budgets increase the weight of rent affordability).
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 1.25, mb: 2 }}>
            {(Object.keys(location.weights) as (keyof typeof location.weights)[]).map((key) => (
              <Box key={key}>
                <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                  <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'capitalize' }}>{COMPONENT_LABELS[key]}</Typography>
                  <Typography variant="caption" fontWeight={750}>{Math.round(location.weights[key] * 1000) / 10}%</Typography>
                </Stack>
                <LinearProgress variant="determinate" value={clamp(location.weights[key] * 250, 0, 100)} sx={{ height: 6, borderRadius: 99, mt: 0.4, bgcolor: 'rgba(23,37,30,0.08)', '& .MuiLinearProgress-bar': { borderRadius: 99 } }} />
              </Box>
            ))}
          </Box>
          <Box component="ul" sx={{ m: 0, pl: 2.25, display: 'flex', flexDirection: 'column', gap: 0.6 }}>
            {location.dataNotes.map((note, index) => <li key={index}><Typography variant="body2" color="text.secondary">{note}</Typography></li>)}
            <li><Typography variant="body2" color="text.secondary">Top three districts are always marked Top priority; remaining tiers use thresholds: ≥68 top priority, ≥58 strong candidate, ≥50 worth considering, otherwise secondary.</Typography></li>
            <li><Typography variant="body2" color="text.secondary">This score is a decision aid, not a guarantee. Always validate foot traffic, rent, and competitors on site before signing a lease.</Typography></li>
          </Box>
        </AccordionDetails>
      </Accordion>
    </Box>
  );
}
