import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Link,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useMemo } from 'react';
import type { SourceCategory } from '~/shared/types';
import { formatNumber, formatPercent } from '~/shared/format';
import { navigate } from '~/web/app/router';
import { tokens } from '~/web/app/theme';
import { PageContainer } from '~/web/components/ui/PageContainer';
import { PageHeader } from '~/web/components/ui/PageHeader';
import { StatCard } from '~/web/components/ui/StatCard';
import { useAnalysisSessionStore } from '~/web/features/analysis/sessionStore';
import { useConfigQuery } from '~/web/features/config/queries';

const GROUP_ORDER: SourceCategory[] = [
  'food-review',
  'business-media',
  'official-data',
  'trends',
  'maps',
  'aggregator',
  'community',
];
const CRED_LABEL: Record<string, string> = {
  official: 'Official',
  'credible-media': 'Media',
  community: 'Community',
  platform: 'Platform',
};
const ENGINE_LABEL: Record<string, string> = {
  'direct-rss': 'Direct RSS',
  'google-news': 'Google News RSS',
  'google-news-rss': 'Google News queries',
  'trends-rss': 'Google Trends RSS',
  overpass: 'Overpass (OSM)',
  'reddit-json': 'Reddit JSON',
  embedded: 'Embedded dataset',
  reference: 'Reference',
};

export function SourcesPage() {
  const config = useConfigQuery().data!;

  const startNew = () => {
    useAnalysisSessionStore.getState().clearBrief();
    navigate('/');
  };

  const groups = useMemo(
    () =>
      GROUP_ORDER.map((category) => ({
        key: category,
        label: config.sourceCategoryLabels[category] ?? category,
        items: config.sources.filter((source) => source.category === category),
      })).filter((group) => group.items.length > 0),
    [config.sourceCategoryLabels, config.sources],
  );
  const districts = useMemo(
    () => [...config.city.districts].sort((a, b) => b.population2024 - a.population2024),
    [config.city.districts],
  );

  return (
    <PageContainer sx={{ py: { xs: 2.5, md: 3.5 }, pb: { xs: 4, md: 5 }, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <PageHeader
        title="Sources"
        subtitle={`${config.sources.length} free public sources · ${config.city.districtCount} districts · BPS 2024 baseline`}
        actions={
          <Button size="small" variant="contained" startIcon={<AddRoundedIcon />} onClick={startNew}>
            New analysis
          </Button>
        }
      />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
          gap: 1.5,
        }}
      >
        <StatCard label="Sources" value={config.sources.length} sub="Registered free sources" />
        <StatCard label="Districts" value={config.city.districtCount} sub={`${config.city.areaKm2} km²`} />
        <StatCard
          label="Population (2024)"
          value={formatNumber(config.city.population2024)}
          sub={`+${formatPercent(config.city.growthPct, 2)} / year`}
        />
        <StatCard label="Data cost" value="IDR 0" sub="No paid APIs" accent />
      </Box>

      <Card sx={{ p: { xs: 2, sm: 2.5 }, minWidth: 0 }}>
        <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap' }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h5" component="h2">
              Official Bandung dataset
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: '80ch', fontSize: '0.8rem' }}>
              Population and growth by district from Statistics Indonesia (BPS) Bandung City. Other indices are editable planning
              estimates explained in each report.
            </Typography>
          </Box>
          <Chip size="small" color="primary" label="BPS 2024" />
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, fontSize: '0.7rem' }}>
          {config.city.populationSource}.{' '}
          <Link href={config.city.populationSourceUrl} target="_blank" rel="noopener noreferrer" sx={{ fontSize: '0.7rem' }}>
            Open BPS <OpenInNewRoundedIcon sx={{ fontSize: 11, verticalAlign: '-1px' }} />
          </Link>
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, fontSize: '0.68rem' }}>
          {config.city.populationNote}
        </Typography>
        <Accordion sx={{ mt: 1.75 }}>
          <AccordionSummary
            expandIcon={<ExpandMoreRoundedIcon />}
            sx={{ minHeight: 38, px: 1.25, '& .MuiAccordionSummary-content': { my: 0.5 } }}
          >
            <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.78rem' }}>
              View all 30 districts (2024 population & hotspots)
            </Typography>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 0, pt: 0 }}>
            <TableContainer>
              <Table size="small" sx={{ minWidth: 620 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Code</TableCell>
                    <TableCell>District</TableCell>
                    <TableCell align="right">Population</TableCell>
                    <TableCell align="right">Growth</TableCell>
                    <TableCell>Character & hotspots</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {districts.map((district) => (
                    <TableRow key={district.id}>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.7rem' }}>{district.code}</TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.78rem' }}>
                          {district.name}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">{formatNumber(district.population2024)}</TableCell>
                      <TableCell align="right">{formatPercent(district.growthPct, 2)}</TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontSize: '0.76rem' }}>
                          {district.character}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.66rem' }}>
                          {district.hotspots.slice(0, 3).join(' · ')}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </AccordionDetails>
        </Accordion>
      </Card>

      {groups.map((group) => (
        <Box key={group.key} sx={{ minWidth: 0 }}>
          <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', gap: 2, mb: 1.25 }}>
            <Typography
              component="h2"
              sx={{ fontFamily: "'Figtree Variable', Figtree, sans-serif", fontWeight: 800, fontSize: '0.92rem' }}
            >
              {group.label}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }}>
              {group.items.length} sources
            </Typography>
          </Stack>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(3, minmax(0, 1fr))' },
              gap: 1.5,
            }}
          >
            {group.items.map((source) => (
              <Card key={source.id} sx={{ p: 1.75, display: 'flex', flexDirection: 'column', gap: 0.75, minWidth: 0 }}>
                <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontSize: '0.82rem', lineHeight: 1.3, minWidth: 0 }}>
                    {source.url ? (
                      <Link
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        color="inherit"
                        sx={{ color: 'text.primary' }}
                      >
                        {source.name}
                        <OpenInNewRoundedIcon sx={{ fontSize: 11, ml: 0.4, verticalAlign: '-1px' }} />
                      </Link>
                    ) : (
                      source.name
                    )}
                  </Typography>
                  <Chip
                    size="small"
                    label={CRED_LABEL[source.credibility] ?? source.credibility}
                    color={source.credibility === 'official' || source.credibility === 'credible-media' ? 'primary' : 'default'}
                    variant="outlined"
                    sx={{ flex: 'none', fontSize: '0.58rem', height: 20 }}
                  />
                </Stack>
                <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  <Chip
                    size="small"
                    label={source.region}
                    sx={{
                      bgcolor: tokens.tagFill,
                      color: 'text.secondary',
                      textTransform: 'capitalize',
                      height: 20,
                      fontSize: '0.58rem',
                    }}
                  />
                  <Chip
                    size="small"
                    label={ENGINE_LABEL[source.engine] ?? source.engine}
                    variant="outlined"
                    sx={{ height: 20, fontSize: '0.58rem' }}
                  />
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.76rem', lineHeight: 1.45 }}>
                  {source.description}
                </Typography>
                {source.note ? (
                  <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.66rem', lineHeight: 1.4 }}>
                    {source.note}
                  </Typography>
                ) : null}
              </Card>
            ))}
          </Box>
        </Box>
      ))}

      <Card sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mb: 1.25 }}>
          <ShieldOutlinedIcon sx={{ fontSize: 17, color: 'primary.main' }} />
          <Typography variant="h5" component="h2">
            Ground rules
          </Typography>
        </Stack>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5 }}>
          <Box
            component="ul"
            sx={{
              m: 0,
              pl: 2,
              display: 'flex',
              flexDirection: 'column',
              gap: 0.5,
              '& li': { fontSize: '0.76rem', color: 'text.secondary', lineHeight: 1.45 },
            }}
          >
            <li>Public pages only; robots.txt respected. No logins, paywalls, or CAPTCHA bypass.</li>
            <li>RSS, Google News, Google Trends, and OpenStreetMap/Overpass — all free.</li>
            <li>TikTok, Instagram, X, and Google Maps are never scraped; add them as manual signals.</li>
          </Box>
          <Box
            component="ul"
            sx={{
              m: 0,
              pl: 2,
              display: 'flex',
              flexDirection: 'column',
              gap: 0.5,
              '& li': { fontSize: '0.76rem', color: 'text.secondary', lineHeight: 1.45 },
            }}
          >
            <li>Location indices and ingredient prices are planning estimates, not official statistics.</li>
            <li>Google News RSS is for personal reading; use an official API for commercial scale.</li>
            <li>AI output is grounded in supplied data but can be wrong — verify numbers and links.</li>
          </Box>
        </Box>
      </Card>

      <Alert severity="warning" variant="outlined" sx={{ fontSize: '0.78rem' }}>
        MarketPilot is a research tool. Reports are not financial, legal, or licensing advice. Validate costs, demand, and permits
        in the field.
      </Alert>
    </PageContainer>
  );
}
