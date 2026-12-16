import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import { Box, Card, Chip, Typography } from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import type { AnalysisReport, DistrictScore } from '~/shared/types';
import { SectionHeading } from '~/web/components/ui/SectionHeading';
import { AdditionalPicks } from '~/web/features/reports/components/tabs/locations/AdditionalPicks';
import { DistrictDetail } from '~/web/features/reports/components/tabs/locations/DistrictDetail';
import { DistrictRankingTable } from '~/web/features/reports/components/tabs/locations/DistrictRankingTable';
import { LocationMethodology } from '~/web/features/reports/components/tabs/locations/LocationMethodology';
import { TopDistrictCards } from '~/web/features/reports/components/tabs/locations/TopDistrictCards';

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
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <SectionHeading
        eyebrow="Strategic locations"
        title="Which districts"
        accent="make the most sense?"
        subtitle={`All 30 Bandung City districts are scored for a ${location.focusLabel.toLowerCase()} focus and your starting budget. Every component is shown so you can judge the ranking yourself.`}
        action={
          <Chip
            size="small"
            variant="outlined"
            color={location.osmStatus === 'live' ? 'primary' : 'default'}
            icon={<PlaceOutlinedIcon sx={{ fontSize: 14 }} />}
            label={location.osmStatus === 'live' ? 'OpenStreetMap POIs live' : 'Editorial baseline (OSM unavailable)'}
          />
        }
      />

      <Card
        sx={{ p: 3, display: 'flex', gap: 2, alignItems: 'flex-start', background: 'linear-gradient(145deg, #ffffff, #f6f9fa)' }}
      >
        <Box
          sx={{
            width: 42,
            height: 42,
            borderRadius: 1.5,
            bgcolor: 'primary.main',
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            flex: 'none',
          }}
        >
          <AutoAwesomeRoundedIcon sx={{ fontSize: 21 }} />
        </Box>
        <Box>
          <Typography variant="h6">Location strategy</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {location.aiStrategyNote}
          </Typography>
          {location.channelFit ? (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 1, pt: 1, borderTop: '1px dashed', borderColor: 'divider' }}
            >
              {location.channelFit}
            </Typography>
          ) : null}
        </Box>
      </Card>

      <TopDistrictCards location={location} />
      <AdditionalPicks location={location} picks={extraPicks} />
      <DistrictRankingTable location={location} selectedId={selectedId} onSelect={setSelectedId} />
      {selected ? <DistrictDetail selected={selected} location={location} /> : null}
      <LocationMethodology location={location} />
    </Box>
  );
}
