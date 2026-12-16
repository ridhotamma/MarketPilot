import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import { Alert, Box, Card, Chip, Link, Stack, Typography } from '@mui/material';
import type { AnalysisReport, ResearchSourceInfo, SourceCategory } from '~/shared/types';
import { formatNumber } from '~/shared/format';
import { SectionHeading } from '~/web/components/ui/SectionHeading';
import { SignalList } from '~/web/components/ui/SignalList';
import { StatCard } from '~/web/components/ui/StatCard';

const GROUP_ORDER: SourceCategory[] = ['news', 'trends', 'maps', 'official-data', 'community', 'reference'];
const GROUP_LABELS: Record<string, string> = {
  news: 'News & media',
  trends: 'Search trends',
  maps: 'Maps & place data',
  'official-data': 'Official & reference data',
  community: 'Community & manual signals',
  reference: 'Reference',
};
const CRED_LABELS: Record<string, string> = {
  official: 'Official source',
  'credible-media': 'Credible media',
  community: 'Community / public',
  platform: 'Platform',
};

function statusTone(source: ResearchSourceInfo): 'success' | 'error' | 'default' | 'warning' {
  if (source.status === 'ok') return 'success';
  if (source.status === 'error') return 'error';
  if (source.status === 'empty') return 'default';
  return 'warning';
}

function statusLabel(source: ResearchSourceInfo): string {
  if (source.status === 'ok' && source.id === 'osm-overpass' && source.count > 0)
    return `${source.count} ${source.count === 1 ? 'area' : 'areas'} observed`;
  if (source.status === 'ok' && source.count > 0) return `${source.count} signals`;
  if (source.status === 'ok' && source.count === 0) return 'Used (reference)';
  if (source.status === 'empty') return 'No matching items';
  if (source.status === 'error') return 'Unavailable this run';
  return 'Not used';
}

export function SourcesTab({ report }: { report: AnalysisReport }) {
  const { research, sourcesUsed } = report;
  const grouped = GROUP_ORDER.map((category) => ({
    key: category,
    label: GROUP_LABELS[category] ?? category,
    items: sourcesUsed.filter((source) => source.category === category),
  })).filter((group) => group.items.length > 0);

  const observations = Object.values(research.locationObservations ?? {});
  const liveAreas = observations.filter((observation) => observation.source === 'osm').length;
  const areaCount = observations.length || report.location.rows.length;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.25 }}>
      <SectionHeading
        eyebrow="Sources & evidence"
        title="Where do these"
        accent="numbers come from?"
        subtitle="Full transparency: which sources were tried, their status, the signals collected, and the limits you should know about."
      />

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }, gap: 1.5 }}>
        <StatCard
          label="Signals collected"
          value={formatNumber(research.signals.length)}
          sub={`From ${research.momentum.sourceCount} distinct sources · ${research.momentum.recent30dCount} published in the last 30 days`}
        />
        <StatCard
          label="Signal momentum"
          value={`${research.momentum.score}/100`}
          sub="Research momentum score (not the final trend score)"
        />
        <StatCard
          label="Location data status"
          value={liveAreas > 0 ? 'OpenStreetMap live' : 'Neutral baseline'}
          sub={`${liveAreas}/${areaCount} candidate ${areaCount === 1 ? 'area' : 'areas'} observed · ${report.brief.location}`}
        />
      </Box>

      {research.notes.length > 0 ? (
        <Alert severity="info">
          <Box component="ul" sx={{ m: 0, pl: 2.25 }}>
            {research.notes.map((note, index) => (
              <li key={index}>
                <Typography variant="body2">{note}</Typography>
              </li>
            ))}
          </Box>
        </Alert>
      ) : null}

      {research.queryTerms.length > 0 ? (
        <Stack direction="row" spacing={0.75} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 750 }}>
            Queries executed:
          </Typography>
          {research.queryTerms.map((query) => (
            <Chip key={query} size="small" variant="outlined" label={query} sx={{ bgcolor: '#ffffff' }} />
          ))}
        </Stack>
      ) : null}

      {grouped.map((group) => (
        <Card key={group.key} sx={{ p: 2.5 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 1.5 }}>
            <Typography variant="h6">{group.label}</Typography>
            <Typography variant="caption" color="text.secondary">
              {group.items.filter((source) => source.status === 'ok').length} of {group.items.length} sources contributed
            </Typography>
          </Stack>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5 }}>
            {group.items.map((source) => (
              <Box
                key={source.id}
                sx={{
                  p: 1.75,
                  borderRadius: 3,
                  border: '1px solid',
                  borderColor: source.status === 'error' ? 'rgba(180,35,24,0.2)' : 'divider',
                  bgcolor: source.status === 'error' ? '#fdf2f0' : '#ffffff',
                  opacity: source.status === 'skipped' ? 0.82 : 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 0.75,
                }}
              >
                <Stack
                  direction="row"
                  useFlexGap
                  sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, flexWrap: 'wrap' }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 750 }}>
                    {source.url ? (
                      <Link href={source.url} target="_blank" rel="noopener noreferrer" underline="hover" color="inherit">
                        {source.name} <OpenInNewRoundedIcon sx={{ fontSize: 13, verticalAlign: '-2px' }} />
                      </Link>
                    ) : (
                      source.name
                    )}
                  </Typography>
                  <Chip
                    size="small"
                    color={statusTone(source)}
                    label={statusLabel(source)}
                    sx={{ height: 22, fontSize: '0.68rem' }}
                  />
                </Stack>
                <Stack direction="row" spacing={0.6} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  <Chip
                    size="small"
                    label={source.region}
                    sx={{
                      bgcolor: '#ecf1f5',
                      color: 'text.secondary',
                      height: 21,
                      fontSize: '0.66rem',
                      textTransform: 'capitalize',
                    }}
                  />
                  <Chip
                    size="small"
                    label={CRED_LABELS[source.credibility] ?? source.credibility}
                    variant="outlined"
                    sx={{ height: 21, fontSize: '0.66rem' }}
                  />
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  {source.description}
                </Typography>
                {source.note ? (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ p: 1, borderRadius: 2, bgcolor: '#f6f9fa', border: '1px dashed', borderColor: 'divider' }}
                  >
                    {source.note}
                  </Typography>
                ) : null}
              </Box>
            ))}
          </Box>
        </Card>
      ))}

      <Card sx={{ p: 2.5 }}>
        <Typography variant="h6">All collected signals</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Sorted by relevance and recency. Signal IDs (s1, s2, …) are used as citations in the analysis.
        </Typography>
        <SignalList signals={research.signals} compact />
      </Card>

      <Card sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
          <ShieldOutlinedIcon sx={{ color: 'primary.main' }} />
          <Typography variant="h6">Methodology, research ethics & limits</Typography>
        </Stack>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2.5 }}>
          <Box
            component="ul"
            sx={{
              m: 0,
              pl: 2.25,
              display: 'flex',
              flexDirection: 'column',
              gap: 0.75,
              '& li': { fontSize: '0.84rem', color: 'text.secondary', lineHeight: 1.55 },
            }}
          >
            <li>
              <strong>Google News RSS (region {research.regionCode})</strong> for news; links always point to the original
              article.
            </li>
            <li>
              <strong>Google Trends RSS (geo={research.regionCode})</strong> for what people are searching for right now.
            </li>
            <li>
              <strong>OpenStreetMap Nominatim + Overpass (ODbL)</strong> for geocoding candidate areas and counting local activity
              and transit POIs; missing data falls back to a neutral baseline.
            </li>
            <li>
              <strong>World Bank Open Data</strong> is available as a free manual reference; no paid APIs are required.
            </li>
            <li>
              <strong>Manual article scraper</strong> respects <code>robots.txt</code>, without logins, paywalls, or CAPTCHAs.
            </li>
          </Box>
          <Box
            component="ul"
            sx={{
              m: 0,
              pl: 2.25,
              display: 'flex',
              flexDirection: 'column',
              gap: 0.75,
              '& li': { fontSize: '0.84rem', color: 'text.secondary', lineHeight: 1.55 },
            }}
          >
            <li>
              <strong>Not scraped automatically:</strong> TikTok, Instagram, X, and Google Maps (login requirements / terms). Use
              manual signals for findings from those platforms.
            </li>
            <li>
              <strong>Reddit</strong> is best-effort; its public endpoint often returns 403.
            </li>
            <li>
              <strong>Google News RSS</strong> is a public feed for personal reading; use an official news API for commercial
              products.
            </li>
            <li>
              <strong>Cost inputs and location scores</strong> are planning estimates, not field survey results or official
              statistics.
            </li>
            <li>
              <strong>AI can be wrong.</strong> Always check source links and calculator numbers before making decisions.
            </li>
          </Box>
        </Box>
        <Box sx={{ mt: 2, p: 1.5, borderRadius: 3, bgcolor: '#f6f9fa', border: '1px dashed', borderColor: 'divider' }}>
          <Typography variant="caption" color="text.secondary">
            MarketPilot is a research and planning tool. This report is not financial, legal, licensing, or permit advice. For
            business registration, permits, tax, or regulatory obligations, consult the relevant authorities or a qualified
            advisor.
          </Typography>
        </Box>
      </Card>
    </Box>
  );
}
