import { Alert, Box, Card, Chip, Link, Stack, Typography } from '@mui/material';
import type { AnalysisReport, ResearchSourceInfo, SourceCategory } from '~/shared/types';
import { formatNumber } from '~/shared/format';
import { BulletList } from '~/web/components/ui/BulletList';
import { SectionHeading } from '~/web/components/ui/SectionHeading';
import { SignalList } from '~/web/components/ui/SignalList';
import { StatCard } from '~/web/components/ui/StatCard';
import { EmptyState } from '~/web/components/ui/StateViews';
import { Strong } from '~/web/components/ui/Strong';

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
  official: 'Official',
  'credible-media': 'Media',
  community: 'Community',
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
    return `${source.count} ${source.count === 1 ? 'area' : 'areas'}`;
  if (source.status === 'ok' && source.count > 0) return `${source.count} signals`;
  if (source.status === 'ok' && source.count === 0) return 'Reference';
  if (source.status === 'empty') return 'No matches';
  if (source.status === 'error') return 'Unavailable';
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
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <SectionHeading
        title="Where do these"
        accent="numbers come from?"
        subtitle="Sources tried, their status, collected signals, and the limits to keep in mind."
      />

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }, gap: 1.5 }}>
        <StatCard
          label="Signals collected"
          value={formatNumber(research.signals.length)}
          sub={`${research.momentum.sourceCount} sources · ${research.momentum.recent30dCount} in last 30 days`}
        />
        <StatCard label="Signal momentum" value={`${research.momentum.score}/100`} sub="Research momentum score" />
        <StatCard
          label="Location data"
          value={liveAreas > 0 ? 'OpenStreetMap' : 'Neutral baseline'}
          sub={`${liveAreas}/${areaCount} candidate ${areaCount === 1 ? 'area' : 'areas'} observed`}
        />
      </Box>

      {research.notes.length > 0 ? (
        <Alert severity="info">
          <BulletList items={research.notes} />
        </Alert>
      ) : null}

      {research.queryTerms.length > 0 ? (
        <Stack direction="row" spacing={0.75} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
            Queries:
          </Typography>
          {research.queryTerms.map((query) => (
            <Chip key={query} size="small" variant="outlined" label={query} />
          ))}
        </Stack>
      ) : null}

      {grouped.map((group) => (
        <Card key={group.key} sx={{ p: 2.25 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 1.25 }}>
            <Typography variant="h6">{group.label}</Typography>
            <Typography variant="caption" color="text.secondary">
              {group.items.filter((source) => source.status === 'ok').length} of {group.items.length} contributed
            </Typography>
          </Stack>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
              gap: 1.5,
            }}
          >
            {group.items.map((source) => (
              <Box
                key={source.id}
                sx={{
                  p: 1.75,
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: source.status === 'error' ? 'error.light' : 'divider',
                  bgcolor: source.status === 'error' ? 'error.light' : 'background.paper',
                  opacity: source.status === 'skipped' ? 0.8 : 1,
                }}
              >
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {source.url ? (
                      <Link href={source.url} target="_blank" rel="noopener noreferrer" color="inherit">
                        {source.name}
                      </Link>
                    ) : (
                      source.name
                    )}
                  </Typography>
                  <Chip size="small" variant="outlined" color={statusTone(source)} label={statusLabel(source)} />
                </Stack>
                <Stack direction="row" spacing={0.75} sx={{ mt: 0.6 }}>
                  <Typography variant="caption" color="text.secondary">
                    {source.region}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    ·
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {CRED_LABELS[source.credibility] ?? source.credibility}
                  </Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.6 }}>
                  {source.description}
                </Typography>
                {source.note ? (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
                    {source.note}
                  </Typography>
                ) : null}
              </Box>
            ))}
          </Box>
        </Card>
      ))}

      <Card sx={{ p: 2.25 }}>
        <Typography variant="h6">All collected signals</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, mb: 1 }}>
          Sorted by relevance and recency. Signal IDs (s1, s2, …) are used as citations.
        </Typography>
        {research.signals.length === 0 ? (
          <EmptyState
            art="research-empty"
            inline
            compact
            title="No signals collected"
            text="Network research found no matching articles. Add manual signals when you have relevant links or notes."
          />
        ) : (
          <SignalList signals={research.signals} compact />
        )}
      </Card>

      <Card sx={{ p: 2.25 }}>
        <Typography variant="h6">Methodology & limits</Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
            gap: 2.5,
            mt: 1,
          }}
        >
          <BulletList
            items={[
              <>
                <Strong>Google News RSS ({research.regionCode})</Strong> for news; links point to the original article.
              </>,
              <>
                <Strong>Google Trends RSS</Strong> for current search topics in {research.regionCode}.
              </>,
              <>
                <Strong>OpenStreetMap (Nominatim + Overpass)</Strong> for geocoding and local activity/transit counts; missing
                data falls back to a neutral baseline.
              </>,
              <>
                <Strong>World Bank Open Data</Strong> is available as a free manual reference.
              </>,
              <>
                <Strong>Manual links</Strong> respect <Box component="code">robots.txt</Box>; no logins, paywalls, or CAPTCHAs.
              </>,
            ]}
          />
          <BulletList
            items={[
              <>
                <Strong>Not scraped automatically:</Strong> TikTok, Instagram, X, and Google Maps.
              </>,
              <>
                <Strong>Reddit</Strong> is best-effort; its public endpoint often returns 403.
              </>,
              <>
                <Strong>Google News RSS</Strong> is for personal reading; use an official API at commercial scale.
              </>,
              <>
                <Strong>Cost inputs and location scores</Strong> are planning estimates, not field survey results.
              </>,
              <>
                <Strong>AI can be wrong.</Strong> Verify source links and calculator numbers before deciding.
              </>,
            ]}
          />
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
          MarketPilot is a research and planning tool. Not financial, legal, licensing, or permit advice.
        </Typography>
      </Card>
    </Box>
  );
}
