import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import { Alert, Box, Card, Chip, Link, Stack, Typography } from '@mui/material';
import type { AnalysisReport, ResearchSourceInfo, SourceCategory } from '~/shared/types';
import { formatNumber } from '~/shared/format';
import { SectionHeading } from '~/web/components/ui/SectionHeading';
import { SignalList } from '~/web/components/ui/SignalList';
import { StatCard } from '~/web/components/ui/StatCard';

const GROUP_ORDER: SourceCategory[] = [
  'food-review',
  'business-media',
  'official-data',
  'trends',
  'maps',
  'aggregator',
  'community',
];
const GROUP_LABELS: Record<string, string> = {
  'food-review': 'Food reviews & culinary media',
  'business-media': 'Business, SME & economy media',
  'official-data': 'Official data & statistics',
  trends: 'Search trends',
  maps: 'Maps & POIs',
  aggregator: 'News aggregators',
  community: 'Community & social',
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
  if (source.status === 'ok' && source.count > 0) return `${source.count} signals`;
  if (source.status === 'ok' && source.count === 0) return 'Used (dataset / reference)';
  if (source.status === 'empty') return 'No matching articles';
  if (source.status === 'error') return 'Failed during research';
  return 'Not used';
}

export function SourcesTab({ report }: { report: AnalysisReport }) {
  const { research, sourcesUsed } = report;
  const grouped = GROUP_ORDER.map((category) => ({
    key: category,
    label: GROUP_LABELS[category] ?? category,
    items: sourcesUsed.filter((source) => source.category === category),
  })).filter((group) => group.items.length > 0);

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
          value={research.poiStatus === 'live' ? 'OSM live' : 'Editorial baseline'}
          sub="Population: BPS Bandung City 2024 (30 districts)"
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
              <strong>Public RSS & Google News RSS</strong> for news; links always point to the original article.
            </li>
            <li>
              <strong>Google Trends RSS (geo=ID)</strong> for what people are searching for right now.
            </li>
            <li>
              <strong>BPS Bandung City (2024)</strong> for population and growth across 30 districts; other indices are editorial.
            </li>
            <li>
              <strong>OpenStreetMap / Overpass (ODbL)</strong> for food & drink POI counts when mirrors are available.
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
              <strong>Ingredient prices and location indices</strong> are planning estimates, not field survey results.
            </li>
            <li>
              <strong>AI can be wrong.</strong> Always check source links and calculator numbers before making decisions.
            </li>
          </Box>
        </Box>
        <Box sx={{ mt: 2, p: 1.5, borderRadius: 3, bgcolor: '#f6f9fa', border: '1px dashed', borderColor: 'divider' }}>
          <Typography variant="caption" color="text.secondary">
            MarketPilot is a research and planning tool. This report is not financial, legal, or licensing advice. For business
            permits, halal certification, and tax obligations, consult the relevant authorities or a qualified advisor.
          </Typography>
        </Box>
      </Card>
    </Box>
  );
}
