import AddRoundedIcon from '@mui/icons-material/AddRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import { Alert, Box, Button, Card, Chip, Link, Stack, Typography } from '@mui/material';
import { useMemo } from 'react';
import type { SourceCategory } from '~/shared/types';
import { navigate } from '~/web/app/router';
import { tokens } from '~/web/app/theme';
import { PageContainer } from '~/web/components/ui/PageContainer';
import { PageHeader } from '~/web/components/ui/PageHeader';
import { StatCard } from '~/web/components/ui/StatCard';
import { useAnalysisSessionStore } from '~/web/features/analysis/sessionStore';
import { useConfigQuery } from '~/web/features/config/queries';

const GROUP_ORDER: SourceCategory[] = ['news', 'trends', 'maps', 'official-data', 'community'];
const CRED_LABEL: Record<string, string> = {
  official: 'Official',
  'credible-media': 'Media',
  community: 'Community',
  platform: 'Platform',
};
const ENGINE_LABEL: Record<string, string> = {
  'google-news-rss': 'Google News RSS',
  'trends-rss': 'Google Trends RSS',
  overpass: 'OpenStreetMap (Overpass)',
  'reddit-json': 'Reddit JSON',
  reference: 'Reference / manual',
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

  return (
    <PageContainer sx={{ py: { xs: 2.5, md: 3.5 }, pb: { xs: 4, md: 5 }, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <PageHeader
        title="Sources"
        subtitle={`${config.sources.length} free public sources · works for any business model and location`}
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
        <StatCard label="Business models" value={config.categories.length} sub="Generic starting templates" />
        <StatCard label="Location" value="Any" sub="Free-text city, region, or market" />
        <StatCard label="Data cost" value="Free" sub="No paid APIs" accent />
      </Box>

      <Card sx={{ p: { xs: 2, sm: 2.5 }, minWidth: 0 }}>
        <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap' }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h5" component="h2">
              How location research works
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: '82ch', fontSize: '0.8rem' }}>
              Enter any location and, optionally, a few candidate areas to compare. MarketPilot geocodes each area with
              OpenStreetMap’s free Nominatim service and counts local activity and transit POIs with Overpass inside a sampled
              radius. When that data is unavailable, the scoring engine falls back to an explicit neutral 50/100 baseline.
            </Typography>
          </Box>
          <Chip size="small" color="primary" label="OpenStreetMap · ODbL" />
        </Stack>
        <Box
          component="ul"
          sx={{
            m: 0,
            mt: 1.5,
            pl: 2.25,
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
            gap: 0.6,
            '& li': { fontSize: '0.78rem', color: 'text.secondary', lineHeight: 1.5 },
          }}
        >
          <li>Candidate areas default to the main location when you do not list specific areas.</li>
          <li>
            Activity counts cover shops, amenities, offices, leisure, and tourism POIs; transit counts cover public transport, bus
            stops, and rail stations.
          </li>
          <li>No city-specific dataset is embedded — the same method works worldwide.</li>
          <li>Location scores are relative to your candidate set and must be validated in person.</li>
        </Box>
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
            <li>Google News RSS, Google Trends RSS, OpenStreetMap/Nominatim/Overpass, and Reddit public JSON — all free.</li>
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
            <li>Cost inputs and location scores are planning estimates, not official statistics.</li>
            <li>Google News RSS is for personal reading; use an official API at commercial scale.</li>
            <li>AI output is grounded in supplied data but can be wrong — verify numbers and links.</li>
          </Box>
        </Box>
      </Card>

      <Alert severity="warning" variant="outlined" sx={{ fontSize: '0.78rem' }}>
        MarketPilot is a research and planning tool. Reports are not financial, legal, licensing, or permit advice. Validate
        costs, demand, and local regulations in the field.
      </Alert>
    </PageContainer>
  );
}
