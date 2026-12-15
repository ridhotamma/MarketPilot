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
  Container,
  Link,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import { useMemo } from 'react';
import type { SourceCategory } from '~/shared/types';
import { formatNumber, formatPercent } from '~/shared/format';
import { SectionHeading } from '~/web/components/common/SectionHeading';
import { StatCard } from '~/web/components/common/StatCard';
import { navigate } from '~/web/router';
import { useAppStore } from '~/web/store/appStore';
import { useAnalysisStore } from '~/web/store/analysisStore';
import { Stack, Typography } from '~/web/components/common/primitives';

const GROUP_ORDER: SourceCategory[] = ['food-review', 'business-media', 'official-data', 'trends', 'maps', 'aggregator', 'community'];
const CRED_LABEL: Record<string, string> = { official: 'Official source', 'credible-media': 'Credible media', community: 'Community / public', platform: 'Platform' };
const CRED_COLOR: Record<string, 'success' | 'info' | 'warning' | 'default'> = { official: 'success', 'credible-media': 'info', community: 'warning', platform: 'default' };
const ENGINE_LABEL: Record<string, string> = {
  'direct-rss': 'Direct RSS',
  'google-news': 'via Google News RSS',
  'google-news-rss': 'Google News RSS queries',
  'trends-rss': 'Google Trends RSS',
  overpass: 'Overpass API (OSM)',
  'reddit-json': 'Public JSON (best effort)',
  embedded: 'Embedded dataset',
  reference: 'Manual reference',
};

export function SourcesPage() {
  const config = useAppStore((state) => state.config)!;
  const startNew = () => {
    useAnalysisStore.setState({ lastBrief: null });
    navigate('/');
  };

  const groups = useMemo(
    () => GROUP_ORDER.map((category) => ({ key: category, label: config.sourceCategoryLabels[category] ?? category, items: config.sources.filter((source) => source.category === category) })).filter((group) => group.items.length > 0),
    [config.sourceCategoryLabels, config.sources],
  );
  const districts = useMemo(() => [...config.city.districts].sort((a, b) => b.population2024 - a.population2024), [config.city.districts]);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 5.5 }, display: 'flex', flexDirection: 'column', gap: 3 }} className="pp-fade-up">
      <SectionHeading
        eyebrow="Sources & methodology"
        title="Free sources, fully traceable."
        subtitle="PasarPilot uses no paid APIs. Here is every source, how it is accessed, and its limits — so you can judge every number in a report yourself."
        action={<Button variant="contained" color="secondary" startIcon={<AddRoundedIcon />} onClick={startNew}>Start analysis</Button>}
      />

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 1.5 }}>
        <StatCard label="Registered sources" value={config.sources.length} sub="food reviews, business media, official data, trends, maps, community" />
        <StatCard label="Districts in the dataset" value={config.city.districtCount} sub={`${config.city.name} · ${config.city.areaKm2} km²`} />
        <StatCard label="Population baseline (BPS 2024)" value={formatNumber(config.city.population2024)} sub={`Growing ${formatPercent(config.city.growthPct, 2)} per year`} />
        <StatCard label="Data cost" value="IDR 0" sub="No subscription, no paid APIs" accent />
      </Box>

      <Card sx={{ p: 2.5 }}>
        <Stack direction="row" alignItems="flex-start" justifyContent="space-between" gap={1.5} flexWrap="wrap" useFlexGap>
          <Box>
            <Typography variant="h6">Official Bandung City dataset</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4, maxWidth: '80ch' }}>
              Population and growth per district come from Statistics Indonesia (BPS) Bandung City. Other indices (segments, rent, competition, access) are editorial estimates explained below.
            </Typography>
          </Box>
          <Chip size="small" color="success" label="Official data" />
        </Stack>
        <Typography variant="body2" sx={{ mt: 1.25 }}>
          {config.city.populationSource}.{' '}
          <Link href={config.city.populationSourceUrl} target="_blank" rel="noopener noreferrer" underline="hover" sx={{ fontWeight: 650 }}>
            Open BPS Bandung City <OpenInNewRoundedIcon sx={{ fontSize: 13, verticalAlign: '-2px' }} />
          </Link>
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>{config.city.populationNote}</Typography>
        <Accordion sx={{ mt: 2, boxShadow: 'none' }}>
          <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />} sx={{ minHeight: 44, px: 1.25, '& .MuiAccordionSummary-content': { my: 0.75 } }}>
            <Typography variant="body2" fontWeight={700}>View all 30 districts, 2024 population, and sample hotspots</Typography>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 0, pt: 0 }}>
            <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
              <Table size="small" sx={{ minWidth: 640 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Code</TableCell>
                    <TableCell>District</TableCell>
                    <TableCell align="right">Population 2024</TableCell>
                    <TableCell align="right">Growth / year</TableCell>
                    <TableCell>Character & hotspots (editorial)</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {districts.map((district) => (
                    <TableRow key={district.id}>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.74rem' }}>{district.code}</TableCell>
                      <TableCell><Typography variant="body2" fontWeight={750}>{district.name}</Typography></TableCell>
                      <TableCell align="right">{formatNumber(district.population2024)}</TableCell>
                      <TableCell align="right">{formatPercent(district.growthPct, 2)}</TableCell>
                      <TableCell>
                        <Typography variant="body2">{district.character}</Typography>
                        <Typography variant="caption" color="text.secondary">{district.hotspots.slice(0, 3).join(' · ')}</Typography>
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
        <Box key={group.key}>
          <Stack direction="row" alignItems="baseline" justifyContent="space-between" sx={{ mb: 1.25 }}>
            <Typography variant="h5" sx={{ fontSize: '1.35rem' }}>{group.label}</Typography>
            <Typography variant="caption" color="text.secondary">{group.items.length} sources</Typography>
          </Stack>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5 }}>
            {group.items.map((source) => (
              <Card key={source.id} sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                <Stack direction="row" alignItems="flex-start" justifyContent="space-between" gap={1} flexWrap="wrap" useFlexGap>
                  <Typography variant="subtitle2" fontWeight={750} sx={{ fontSize: '0.9rem' }}>
                    {source.url ? (
                      <Link href={source.url} target="_blank" rel="noopener noreferrer" underline="hover" color="inherit">
                        {source.name} <OpenInNewRoundedIcon sx={{ fontSize: 13, verticalAlign: '-2px' }} />
                      </Link>
                    ) : source.name}
                  </Typography>
                  <Chip size="small" label={CRED_LABEL[source.credibility] ?? source.credibility} color={CRED_COLOR[source.credibility] ?? 'default'} variant="outlined" />
                </Stack>
                <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                  <Chip size="small" label={source.region} sx={{ bgcolor: '#F4EDDD', color: 'text.secondary', textTransform: 'capitalize' }} />
                  <Chip size="small" label={ENGINE_LABEL[source.engine] ?? source.engine} sx={{ bgcolor: 'rgba(21,80,59,0.08)', color: 'primary.main' }} />
                </Stack>
                <Typography variant="body2" color="text.secondary">{source.description}</Typography>
                {source.note ? (
                  <Typography variant="caption" color="text.secondary" sx={{ p: 1.1, borderRadius: 2, bgcolor: '#FBF6EA', border: '1px dashed', borderColor: 'divider' }}>{source.note}</Typography>
                ) : null}
              </Card>
            ))}
          </Box>
        </Box>
      ))}

      <Card sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
          <ShieldOutlinedIcon sx={{ color: 'primary.main' }} />
          <Typography variant="h6">Research ground rules</Typography>
        </Stack>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
          <Stack component="ul" spacing={1} sx={{ m: 0, pl: 2.25, '& li': { fontSize: '0.85rem', color: 'text.secondary', lineHeight: 1.55 } }}>
            <li>Only public pages allowed by <code>robots.txt</code> are fetched; no logins, paywalls, CAPTCHAs, or proxy rotation.</li>
            <li>RSS and Google News RSS are cached politely in SQLite and always link to the original article.</li>
            <li>No paid APIs. Google Trends, Overpass/OSM, and public RSS are all free.</li>
            <li>TikTok, Instagram, X, and Google Maps are not scraped automatically — add findings as manual signals.</li>
          </Stack>
          <Stack component="ul" spacing={1} sx={{ m: 0, pl: 2.25, '& li': { fontSize: '0.85rem', color: 'text.secondary', lineHeight: 1.55 } }}>
            <li><strong>Google News RSS</strong> is intended for personal feed reading; use an official news API for large commercial products.</li>
            <li><strong>Editorial indices</strong> (segments, rent, competition, access) are PasarPilot planning estimates, not official statistics.</li>
            <li><strong>Overpass API</strong> public mirrors can be busy; if they fail, the baseline is used and flagged in the report.</li>
            <li><strong>AI can be wrong.</strong> AI analysis is grounded in the supplied data, but always verify figures and links before deciding.</li>
          </Stack>
        </Box>
      </Card>

      <Alert severity="warning" variant="outlined">
        PasarPilot is a research and planning tool. Reports are not financial, legal, or licensing advice. Always validate costs, demand, and permits in the field.
      </Alert>
    </Container>
  );
}
