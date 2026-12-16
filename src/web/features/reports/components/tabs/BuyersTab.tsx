import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import { Avatar, Box, Card, Chip, Stack, Typography } from '@mui/material';
import type { AnalysisReport, Persona } from '~/shared/types';
import { formatAmount } from '~/shared/format';
import { BulletList } from '~/web/components/ui/BulletList';
import { SectionHeading } from '~/web/components/ui/SectionHeading';
import { StatCard } from '~/web/components/ui/StatCard';
import { Strong } from '~/web/components/ui/Strong';

function initials(name: string): string {
  return (
    name
      .replace(/[^A-Za-z\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase())
      .join('') || 'P'
  );
}

function sensitivityColor(level: Persona['priceSensitivity']): 'success' | 'warning' | 'error' {
  return level === 'low' ? 'success' : level === 'medium' ? 'warning' : 'error';
}

function sensitivityLabel(level: Persona['priceSensitivity']): string {
  return level === 'high' ? 'Price sensitive' : level === 'medium' ? 'Moderately price sensitive' : 'Low price sensitivity';
}

function fitColor(fit: string): 'success' | 'warning' | 'default' {
  const lower = fit.toLowerCase();
  return lower.includes('high') ? 'success' : lower.includes('medium') ? 'warning' : 'default';
}

export function BuyersTab({ report }: { report: AnalysisReport }) {
  const { buyers, positioning, pricing, economics } = report;
  const primary = buyers.personas.find((persona) => persona.name === buyers.primaryPersona) ?? buyers.personas[0] ?? null;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <SectionHeading
        title="Who will"
        accent="buy?"
        subtitle="Personas are built from the business model, your brief, and candidate-area observations."
      />

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }, gap: 1.5 }}>
        <StatCard
          icon={<PlaceOutlinedIcon />}
          label="Location"
          value={buyers.marketContext.location}
          sub={`Region ${report.brief.regionCode}`}
        />
        <StatCard
          icon={<GroupsOutlinedIcon />}
          label="Top area"
          value={buyers.marketContext.topArea}
          sub={`Score ${buyers.marketContext.topAreaScore}/100`}
        />
        <StatCard
          label="Starting volume to test"
          value={`${economics.input.unitsPerDay.conservative}–${economics.input.unitsPerDay.optimistic} / day`}
          sub={`Realistic case ${economics.input.unitsPerDay.base} units/day at ${formatAmount(pricing.recommendedPrice)}`}
          accent
        />
      </Box>

      <Card sx={{ p: 2.25 }}>
        <Typography variant="h6">Market size note</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
          {buyers.sizingNote}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
          This is a planning estimate based on template patterns and location data, not primary market research. Validate it with
          real buyers.
        </Typography>
      </Card>

      {primary ? (
        <Card sx={{ p: 2.25, bgcolor: 'primary.light', borderColor: 'rgba(0,117,222,0.2)' }}>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <Avatar sx={{ width: 46, height: 46, bgcolor: 'primary.main', color: 'primary.contrastText' }}>
              {initials(primary.name)}
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 200 }}>
              <Typography variant="caption" sx={{ color: 'primary.dark', fontWeight: 600 }}>
                Primary persona
              </Typography>
              <Typography variant="h6" component="h3" sx={{ mt: 0.25 }}>
                {primary.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.35 }}>
                {primary.description}
              </Typography>
            </Box>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
              <Chip size="small" label={primary.segment || 'Core segment'} />
              <Chip size="small" variant="outlined" label={primary.ageRange || 'All ages'} />
              <Chip size="small" variant="outlined" label={sensitivityLabel(primary.priceSensitivity)} />
            </Stack>
          </Stack>
        </Card>
      ) : null}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
        {buyers.personas.map((persona, index) => (
          <Card key={index} sx={{ p: 2.25, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
              <Avatar sx={{ width: 38, height: 38, bgcolor: 'primary.light', color: 'primary.dark', fontSize: '0.9rem' }}>
                {initials(persona.name)}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle2" sx={{ lineHeight: 1.35 }}>
                  {persona.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {persona.segment} · {persona.ageRange}
                </Typography>
              </Box>
            </Stack>
            {typeof persona.estimatedSharePct === 'number' ? (
              <Typography variant="caption" color="text.secondary">
                Estimated segment share: <Strong>{Math.round(persona.estimatedSharePct)}%</Strong>
              </Typography>
            ) : null}
            <Typography variant="body2" color="text.secondary">
              {persona.description}
            </Typography>
            <Box>
              <Chip
                size="small"
                color={sensitivityColor(persona.priceSensitivity)}
                label={sensitivityLabel(persona.priceSensitivity)}
              />
            </Box>
            <Box sx={{ pt: 1, borderTop: '1px solid', borderColor: 'divider' }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.4 }}>
                Needs
              </Typography>
              <BulletList items={persona.needs} />
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.4 }}>
                Buying triggers
              </Typography>
              <BulletList items={persona.buyingTriggers} />
            </Box>
            <Box sx={{ pt: 1, borderTop: '1px solid', borderColor: 'divider' }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.6 }}>
                Where to find them
              </Typography>
              <Stack direction="row" spacing={0.6} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {persona.whereToFind.map((place, i) => (
                  <Chip key={i} size="small" label={place} sx={{ bgcolor: 'background.default', color: 'text.secondary' }} />
                ))}
              </Stack>
            </Box>
          </Card>
        ))}
      </Box>

      <Card sx={{ p: 2.25 }}>
        <Typography variant="h6">Positioning</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.35, mb: 1.5 }}>
          The core message for your profile, packaging, and promo content.
        </Typography>
        <Box
          component="blockquote"
          sx={{
            m: 0,
            pl: 1.75,
            borderLeft: '3px solid',
            borderColor: 'primary.main',
            fontSize: { xs: '1rem', md: '1.08rem' },
            lineHeight: 1.55,
            color: 'text.primary',
            mb: 2,
          }}
        >
          “{positioning.valueProposition}”
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2.5 }}>
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
              Key differentiators
            </Typography>
            <BulletList items={positioning.differentiators} />
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.6 }}>
              Branding & packaging ideas
            </Typography>
            <Stack direction="row" spacing={0.6} useFlexGap sx={{ flexWrap: 'wrap' }}>
              {positioning.brandingIdeas.map((idea, index) => (
                <Chip key={index} size="small" label={idea} sx={{ bgcolor: 'background.default', height: 'auto', py: 0.35 }} />
              ))}
            </Stack>
          </Box>
        </Box>
      </Card>

      <Card sx={{ p: 2.25 }}>
        <Typography variant="h6">Offer ideas</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.35, mb: 1.5 }}>
          An offer structure that balances a signature option, bundles, and margin.
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
            gap: 1.5,
          }}
        >
          {positioning.offerIdeas.map((offer, index) => (
            <Box
              key={index}
              sx={{
                p: 1.75,
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider',
                display: 'flex',
                flexDirection: 'column',
                gap: 0.5,
              }}
            >
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                {offer.role ? <Chip size="small" variant="outlined" label={offer.role} /> : <Box />}
                {typeof offer.price === 'number' && offer.price > 0 ? (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {formatAmount(offer.price)}
                  </Typography>
                ) : null}
              </Stack>
              <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.4 }}>
                {offer.name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {offer.description}
              </Typography>
            </Box>
          ))}
        </Box>
      </Card>

      <Card sx={{ p: 2.25 }}>
        <Typography variant="h6">Sales channel fit</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.35, mb: 1.5 }}>
          Channels selected in your brief compared with the alternatives.
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5 }}>
          {positioning.salesChannels.map((channel, index) => (
            <Box key={index} sx={{ p: 1.75, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {channel.channel}
                </Typography>
                <Chip size="small" color={fitColor(channel.fit)} label={`Fit: ${channel.fit}`} />
              </Stack>
              <Typography variant="body2" color="text.secondary">
                {channel.notes}
              </Typography>
            </Box>
          ))}
        </Box>
      </Card>
    </Box>
  );
}
