import { Alert, Box, Card, Chip, Link, Stack, Typography } from '@mui/material';
import { useMemo } from 'react';
import type { SourceCategory } from '~/shared/types';
import { PageContainer } from '~/web/components/ui/PageContainer';
import { PageHeader } from '~/web/components/ui/PageHeader';
import { BulletList } from '~/web/components/ui/BulletList';
import { useConfigQuery } from '~/web/features/config/queries';

const GROUP_ORDER: SourceCategory[] = ['news', 'trends', 'maps', 'official-data', 'community'];
const CRED_LABEL: Record<string, string> = {
  official: 'Official',
  'credible-media': 'Media',
  community: 'Community',
  platform: 'Platform',
};

export function SourcesPage() {
  const config = useConfigQuery().data!;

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
    <PageContainer sx={{ py: { xs: 3, md: 4.5 }, pb: { xs: 6, md: 8 }, maxWidth: 1040 }}>
      <PageHeader title="Sources" subtitle="Free public data used for research. No paid APIs." />

      <Alert severity="info" sx={{ mb: 3 }}>
        Any location is geocoded with OpenStreetMap (Nominatim + Overpass). Missing observations fall back to a neutral baseline,
        and no city-specific dataset is embedded.
      </Alert>

      <Stack spacing={3}>
        {groups.map((group) => (
          <Box key={group.key}>
            <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', gap: 2, mb: 1 }}>
              <Typography variant="subtitle2">{group.label}</Typography>
              <Typography variant="caption" color="text.secondary">
                {group.items.length}
              </Typography>
            </Stack>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(auto-fit, minmax(280px, 1fr))' },
                gap: 1.5,
              }}
            >
              {group.items.map((source) => (
                <Card key={source.id} sx={{ p: 2 }}>
                  <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', gap: 1.5 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500, minWidth: 0 }}>
                      {source.url ? (
                        <Link href={source.url} target="_blank" rel="noopener noreferrer" color="inherit">
                          {source.name}
                        </Link>
                      ) : (
                        source.name
                      )}
                    </Typography>
                    <Chip
                      size="small"
                      variant="outlined"
                      label={CRED_LABEL[source.credibility] ?? source.credibility}
                      sx={{ flexShrink: 0 }}
                    />
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                    {source.description}
                  </Typography>
                  {source.note ? (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                      {source.note}
                    </Typography>
                  ) : null}
                </Card>
              ))}
            </Box>
          </Box>
        ))}
      </Stack>

      <Card sx={{ mt: 3, p: 2.5 }}>
        <Typography variant="subtitle2">Ground rules</Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(auto-fit, minmax(280px, 1fr))' },
            gap: 2,
            mt: 1.25,
          }}
        >
          <BulletList
            items={[
              'Public pages only; robots.txt respected. No logins, paywalls, or CAPTCHA bypass.',
              'Google News RSS, Google Trends RSS, OpenStreetMap/Nominatim/Overpass, and Reddit public JSON are free.',
              'TikTok, Instagram, X, and Google Maps are never scraped; add them as manual signals.',
            ]}
          />
          <BulletList
            items={[
              'Cost inputs and location scores are planning estimates, not official statistics.',
              'Google News RSS is for personal reading; use an official API at commercial scale.',
              'AI output is grounded in supplied data but can be wrong — verify numbers and links.',
            ]}
          />
        </Box>
      </Card>

      <Alert severity="warning" sx={{ mt: 2 }}>
        MarketPilot is a research tool. Reports are not financial, legal, licensing, or permit advice.
      </Alert>
    </PageContainer>
  );
}
