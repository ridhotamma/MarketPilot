import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import { Avatar, Box, Card, Chip, LinearProgress, Stack, Typography } from '@mui/material';
import type { AnalysisReport, Persona } from '~/shared/types';
import { formatAmount } from '~/shared/format';
import { SectionHeading } from '~/web/components/ui/SectionHeading';
import { StatCard } from '~/web/components/ui/StatCard';

function initials(name: string): string {
  return (
    name
      .replace(/[^A-Za-z\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase())
      .join('') || 'PP'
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
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.25 }}>
      <SectionHeading
        eyebrow="Target buyers"
        title="Who will"
        accent="buy?"
        subtitle="Personas are built from business-model behavior, your brief, and the candidate-area observations."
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

      <Card
        sx={{
          p: 2.5,
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.25fr) minmax(0, 0.75fr)' },
          gap: 2.5,
          alignItems: 'center',
        }}
      >
        <Box>
          <Typography variant="h6">Market size note</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.6 }}>
            {buyers.sizingNote}
          </Typography>
        </Box>
        <Box sx={{ p: 1.75, borderRadius: 3, bgcolor: 'warning.light', border: '1px solid rgba(36,158,220,0.25)' }}>
          <Typography variant="body2" sx={{ color: '#11567f' }}>
            <strong>Remember:</strong> this is a planning estimate based on template patterns and location data, not primary
            market research. Actual sales are only proven after a pre-order or pilot test.
          </Typography>
        </Box>
      </Card>

      {primary ? (
        <Card
          sx={{
            p: { xs: 2.25, md: 3 },
            color: '#ffffff',
            border: 'none',
            background:
              'radial-gradient(360px 180px at 96% 0%, rgba(255,255,255,0.16), transparent 65%), linear-gradient(135deg, #11567f, #11567f)',
            display: 'flex',
            gap: 2.25,
            alignItems: 'center',
            flexWrap: 'wrap',
          }}
        >
          <Avatar
            sx={{
              width: 58,
              height: 58,
              bgcolor: '#249edc',
              color: '#11567f',
              fontFamily: "'Figtree Variable', Figtree, sans-serif",
              fontWeight: 800,
              fontSize: '1.45rem',
            }}
          >
            {initials(primary.name)}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 220 }}>
            <Typography variant="overline" sx={{ color: '#249edc' }}>
              Primary persona
            </Typography>
            <Typography
              sx={{
                fontFamily: "'Figtree Variable', Figtree, sans-serif",
                fontSize: '1.5rem',
                fontWeight: 800,
                color: '#ffffff',
                lineHeight: 1.2,
              }}
            >
              {primary.name}
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.82)', mt: 0.4 }}>
              {primary.description}
            </Typography>
          </Box>
          <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
            <Chip size="small" label={primary.segment || 'Core segment'} sx={{ bgcolor: '#249edc', color: '#11567f' }} />
            <Chip
              size="small"
              label={primary.ageRange || 'All ages'}
              variant="outlined"
              sx={{ color: '#ffffff', borderColor: 'rgba(255,255,255,0.3)' }}
            />
            <Chip
              size="small"
              label={sensitivityLabel(primary.priceSensitivity)}
              variant="outlined"
              sx={{ color: '#ffffff', borderColor: 'rgba(255,255,255,0.3)' }}
            />
          </Stack>
        </Card>
      ) : null}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
        {buyers.personas.map((persona, index) => (
          <Card key={index} sx={{ p: 2.25, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
              <Avatar
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: '13px',
                  bgcolor: index === 0 ? 'primary.light' : index === 1 ? 'secondary.light' : 'warning.light',
                  color: index === 0 ? '#fff' : '#000000',
                  fontFamily: "'Figtree Variable', Figtree, sans-serif",
                  fontWeight: 800,
                }}
              >
                {initials(persona.name)}
              </Avatar>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 750, lineHeight: 1.25 }}>
                  {persona.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {persona.segment} · {persona.ageRange}
                </Typography>
              </Box>
            </Stack>
            {typeof persona.estimatedSharePct === 'number' ? (
              <Box>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 0.5 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 650 }}>
                    Estimated segment share
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 750 }}>
                    {Math.round(persona.estimatedSharePct)}%
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={Math.round(persona.estimatedSharePct)}
                  sx={{
                    height: 7,
                    borderRadius: 99,
                    bgcolor: 'rgba(36,158,220,0.12)',
                    '& .MuiLinearProgress-bar': { borderRadius: 99, bgcolor: 'secondary.main' },
                  }}
                />
              </Box>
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
            <Box sx={{ pt: 1.25, borderTop: '1px dashed', borderColor: 'divider' }}>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', mb: 0.5 }}
              >
                Needs
              </Typography>
              <Box
                component="ul"
                sx={{ m: 0, pl: 2.1, '& li': { fontSize: '0.82rem', color: 'text.secondary', lineHeight: 1.55 } }}
              >
                {persona.needs.map((need, i) => (
                  <li key={i}>{need}</li>
                ))}
              </Box>
            </Box>
            <Box>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', mb: 0.5 }}
              >
                Buying triggers
              </Typography>
              <Box
                component="ul"
                sx={{ m: 0, pl: 2.1, '& li': { fontSize: '0.82rem', color: 'text.secondary', lineHeight: 1.55 } }}
              >
                {persona.buyingTriggers.map((trigger, i) => (
                  <li key={i}>{trigger}</li>
                ))}
              </Box>
            </Box>
            <Box sx={{ pt: 1.1, borderTop: '1px dashed', borderColor: 'divider' }}>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', mb: 0.6 }}
              >
                Where to find them
              </Typography>
              <Stack direction="row" spacing={0.6} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {persona.whereToFind.map((place, i) => (
                  <Chip
                    key={i}
                    size="small"
                    label={place}
                    sx={{ bgcolor: '#ecf1f5', color: 'text.secondary', height: 23, fontSize: '0.68rem' }}
                  />
                ))}
              </Stack>
            </Box>
          </Card>
        ))}
      </Box>

      <Card sx={{ p: 2.5 }}>
        <Typography variant="h6">Value proposition & positioning</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          The core message for your profile, packaging, and promo content.
        </Typography>
        <Box
          component="blockquote"
          sx={{
            m: 0,
            pl: 2,
            borderLeft: '3px solid #249edc',
            fontFamily: "'Figtree Variable', Figtree, sans-serif",
            fontSize: { xs: '1.15rem', md: '1.35rem' },
            lineHeight: 1.42,
            color: 'primary.dark',
            mb: 2,
          }}
        >
          “{positioning.valueProposition}”
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2.5 }}>
          <Box>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', mb: 1 }}
            >
              Key differentiators
            </Typography>
            <Stack spacing={0.9}>
              {positioning.differentiators.map((item, index) => (
                <Stack key={index} direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                  <CheckCircleRoundedIcon sx={{ fontSize: 17, color: 'success.main', mt: 0.2 }} />
                  <Typography variant="body2">{item}</Typography>
                </Stack>
              ))}
            </Stack>
          </Box>
          <Box>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', mb: 1 }}
            >
              Branding & packaging ideas
            </Typography>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
              {positioning.brandingIdeas.map((idea, index) => (
                <Chip
                  key={index}
                  icon={<LightbulbOutlinedIcon sx={{ fontSize: 14 }} />}
                  label={idea}
                  sx={{
                    bgcolor: '#ecf1f5',
                    color: 'text.secondary',
                    height: 'auto',
                    py: 0.5,
                    '& .MuiChip-label': { whiteSpace: 'normal', lineHeight: 1.4 },
                  }}
                />
              ))}
            </Stack>
          </Box>
        </Box>
      </Card>

      <Card sx={{ p: 2.5 }}>
        <Typography variant="h6">Offer ideas</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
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
                borderRadius: 3,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                gap: 0.6,
              }}
            >
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                {offer.role ? <Chip size="small" variant="outlined" label={offer.role} /> : <span />}
                {typeof offer.price === 'number' && offer.price > 0 ? (
                  <Typography variant="subtitle1" color="primary.main" sx={{ fontWeight: 700 }}>
                    {formatAmount(offer.price)}
                  </Typography>
                ) : null}
              </Stack>
              <Typography variant="body2" sx={{ fontWeight: 750, lineHeight: 1.35 }}>
                {offer.name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {offer.description}
              </Typography>
            </Box>
          ))}
        </Box>
      </Card>

      <Card sx={{ p: 2.5 }}>
        <Typography variant="h6">Sales channel fit</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Channels selected in your brief compared with the alternatives.
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5 }}>
          {positioning.salesChannels.map((channel, index) => (
            <Box key={index} sx={{ p: 1.75, borderRadius: 3, border: '1px solid', borderColor: 'divider', bgcolor: '#ffffff' }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                  <StorefrontOutlinedIcon sx={{ fontSize: 17, color: 'primary.main' }} />
                  <Typography variant="body2" sx={{ fontWeight: 750 }}>
                    {channel.channel}
                  </Typography>
                </Stack>
                <Chip
                  size="small"
                  color={fitColor(channel.fit)}
                  label={`Fit: ${channel.fit}`}
                  sx={{ textTransform: 'capitalize' }}
                />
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
