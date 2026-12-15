import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import LibraryBooksOutlinedIcon from '@mui/icons-material/LibraryBooksOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import { Box, Button, Card, Stack, Typography } from '@mui/material';
import { IdeaForm } from '~/web/features/analysis/components/IdeaForm';
import { useAnalyzeMutation } from '~/web/features/analysis/mutations';
import { useAnalysisSessionStore } from '~/web/features/analysis/sessionStore';
import { useConfigQuery } from '~/web/features/config/queries';
import { useSettingsStore } from '~/web/features/settings/store';
import { navigate } from '~/web/app/router';
import { displayFont, tokens } from '~/web/app/theme';
import { PageContainer } from '~/web/components/ui/PageContainer';
import { SectionHeading } from '~/web/components/ui/SectionHeading';
import { CtaBanner } from '~/web/components/ui/CtaBanner';
import type { IdeaBrief } from '~/shared/types';

const FEATURES = [
  {
    icon: <TrendingUpRoundedIcon />,
    title: 'Trends & signals',
    text: 'Food news, business media, Google Trends, and manual social signals filtered for your idea.',
  },
  {
    icon: <GroupsOutlinedIcon />,
    title: 'Who will buy',
    text: 'Buyer personas, needs, buying triggers, channels, and market context from official BPS data.',
  },
  {
    icon: <CalculateOutlinedIcon />,
    title: 'COGS, price & margin',
    text: 'An interactive calculator for ingredients, fees, break-even, price ladder, and profit scenarios.',
  },
  {
    icon: <PlaceOutlinedIcon />,
    title: 'Strategic locations',
    text: 'All 30 Bandung districts scored on population, buyer fit, competition, rent, access, and delivery.',
  },
  {
    icon: <TaskAltRoundedIcon />,
    title: '30-day action plan',
    text: 'Low-cost validation experiments, weekly milestones, KPIs, and the risks to watch.',
  },
  {
    icon: <AutoAwesomeRoundedIcon />,
    title: 'Any AI provider',
    text: 'OpenAI, Gemini, Claude, OpenRouter, Groq, DeepSeek, Ollama, or any OpenAI-compatible endpoint.',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Describe the idea',
    text: 'Add channels, starting budget, an optional target price, and any manual signals.',
  },
  {
    num: '02',
    title: 'The engine researches',
    text: 'News, trends, BPS district data, and OpenStreetMap POIs are collected and scored deterministically.',
  },
  {
    num: '03',
    title: 'Get an editable report',
    text: 'Buyers, COGS & pricing, a 30-district ranking, and a 30-day plan — with every source shown.',
  },
];

export function HomePage() {
  const config = useConfigQuery().data!;
  const setDrawerOpen = useSettingsStore((state) => state.setDrawerOpen);
  const lastBrief = useAnalysisSessionStore((state) => state.lastBrief);
  const lastReportId = useAnalysisSessionStore((state) => state.lastReportId);
  const analyzeMutation = useAnalyzeMutation();

  const handleSubmit = async (brief: IdeaBrief, refresh: boolean) => {
    const report = await analyzeMutation.mutateAsync({ brief, refresh }).catch(() => null);
    if (report) {
      useAnalysisSessionStore.getState().complete(report);
      navigate(`/reports/${report.id}`);
    }
  };

  const freeSources = config.sources.filter((source) => source.engine !== 'reference').length;

  return (
    <Box>
      <Box
        sx={{
          bgcolor: tokens.surfaceHero,
          backgroundImage:
            'linear-gradient(rgba(36,158,220,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(36,158,220,0.055) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          borderBottom: `1px solid ${tokens.hairlineSoft}`,
        }}
      >
        <PageContainer sx={{ pt: { xs: 5, md: 8 }, pb: { xs: 5, md: 8 } }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.02fr) minmax(0, 0.98fr)' },
              gap: { xs: 5, lg: 7 },
              alignItems: 'center',
            }}
          >
            <Box>
              <Stack
                direction="row"
                spacing={1}
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  mb: 2.5,
                  px: 1.25,
                  py: 0.75,
                  borderRadius: 1,
                  border: `1px solid ${tokens.hairline}`,
                  bgcolor: 'rgba(255,255,255,0.82)',
                }}
              >
                <Box
                  component="span"
                  sx={{
                    fontFamily: displayFont,
                    fontWeight: 900,
                    fontSize: 10.5,
                    letterSpacing: '0.06em',
                    color: 'primary.main',
                  }}
                >
                  NEW
                </Box>
                <Typography variant="caption" sx={{ color: 'text.primary', fontWeight: 700 }}>
                  Free data · Any AI provider · Local-first
                </Typography>
              </Stack>

              <Typography
                component="h1"
                variant="h1"
                sx={{ fontSize: { xs: '2.35rem', sm: '2.9rem', md: '3.15rem', lg: '3.45rem' }, color: 'text.primary' }}
              >
                What will you
                <Box component="span" sx={{ display: 'block', color: 'primary.main' }}>
                  sell in Bandung?
                </Box>
              </Typography>

              <Typography
                variant="body1"
                sx={{ mt: 2.5, fontSize: { xs: '1rem', md: '1.12rem' }, color: 'text.secondary', maxWidth: 570, lineHeight: 1.6 }}
              >
                Type one idea. PasarPilot scans free news, trend, and district data to show{' '}
                <Box component="strong" sx={{ color: 'text.primary', fontWeight: 700 }}>
                  who will buy
                </Box>
                ,{' '}
                <Box component="strong" sx={{ color: 'text.primary', fontWeight: 700 }}>
                  what to charge
                </Box>
                ,{' '}
                <Box component="strong" sx={{ color: 'text.primary', fontWeight: 700 }}>
                  what it costs
                </Box>
                , and{' '}
                <Box component="strong" sx={{ color: 'text.primary', fontWeight: 700 }}>
                  where to sell
                </Box>
                .
              </Typography>

              <Stack direction="row" spacing={{ xs: 3, sm: 5 }} sx={{ mt: 4, flexWrap: 'wrap', rowGap: 2 }}>
                {[
                  {
                    value: `${(config.city.population2024 / 1_000_000).toLocaleString('en-US', { maximumFractionDigits: 2 })}M`,
                    label: 'residents in Bandung',
                  },
                  { value: String(config.city.districtCount), label: 'districts scored' },
                  { value: String(freeSources), label: 'free data sources' },
                ].map((stat) => (
                  <Box key={stat.label}>
                    <Typography
                      sx={{
                        fontFamily: displayFont,
                        fontSize: { xs: '1.8rem', md: '2.1rem' },
                        fontWeight: 900,
                        color: 'primary.main',
                        lineHeight: 0.95,
                        letterSpacing: '-0.03em',
                      }}
                    >
                      {stat.value}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{
                        display: 'block',
                        mt: 0.5,
                        textTransform: 'uppercase',
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        fontSize: 11,
                      }}
                    >
                      {stat.label}
                    </Typography>
                  </Box>
                ))}
              </Stack>

              <Stack direction="row" spacing={1.25} useFlexGap sx={{ mt: 3.5, flexWrap: 'wrap', alignItems: 'center' }}>
                {lastReportId ? (
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<LibraryBooksOutlinedIcon />}
                    endIcon={<ArrowForwardRoundedIcon />}
                    onClick={() => navigate(`/reports/${lastReportId}`)}
                    sx={{ maxWidth: '100%' }}
                  >
                    Open last report
                  </Button>
                ) : null}
                <Button
                  variant="text"
                  size="small"
                  onClick={() => navigate('/sources')}
                  endIcon={<ArrowForwardRoundedIcon />}
                  sx={{ color: 'primary.main', px: 1 }}
                >
                  View {config.sources.length} sources
                </Button>
              </Stack>
            </Box>

            <IdeaForm config={config} initialBrief={lastBrief} onSubmit={(brief, refresh) => void handleSubmit(brief, refresh)} />
          </Box>
        </PageContainer>
      </Box>

      <Box sx={{ bgcolor: tokens.surfaceSoft, py: { xs: 7, md: 11 }, borderBottom: `1px solid ${tokens.hairlineSoft}` }}>
        <PageContainer>
          <SectionHeading
            eyebrow="What you get"
            title="Not just an idea —"
            accent="numbers and next steps."
            align="center"
            subtitle="Every report combines traceable research, an editable cost model, and a clear next step."
          />
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' },
              gap: 2.25,
              mt: 5,
            }}
          >
            {FEATURES.map((feature) => (
              <Card
                key={feature.title}
                sx={{
                  p: 3.25,
                  transition: 'transform 160ms ease, box-shadow 160ms ease',
                  '&:hover': { transform: 'translateY(-3px)', boxShadow: tokens.shadowLevel1 },
                }}
              >
                <Box sx={{ color: 'primary.main', mb: 2, display: 'flex', '& svg': { fontSize: 30 } }}>{feature.icon}</Box>
                <Typography variant="h5" component="h3" sx={{ fontSize: '1.25rem', fontWeight: 800, color: 'text.primary' }}>
                  {feature.title}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontSize: '0.9rem', lineHeight: 1.55 }}>
                  {feature.text}
                </Typography>
              </Card>
            ))}
          </Box>
        </PageContainer>
      </Box>

      <Box sx={{ py: { xs: 7, md: 10 } }}>
        <PageContainer>
          <SectionHeading
            eyebrow="How it works"
            title="From one sentence"
            accent="to a grounded report."
            align="center"
            subtitle="No subscription, no paid APIs. Bring any AI provider — or none at all."
          />
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' },
              gap: 2.25,
              mt: 5,
            }}
          >
            {STEPS.map((step) => (
              <Card key={step.num} sx={{ p: 3.25, bgcolor: tokens.surfaceCard, boxShadow: 'none' }}>
                <Typography
                  sx={{
                    fontFamily: displayFont,
                    fontWeight: 900,
                    fontSize: '2.3rem',
                    lineHeight: 1,
                    color: 'primary.main',
                    letterSpacing: '-0.03em',
                  }}
                >
                  {step.num}
                </Typography>
                <Typography variant="h6" component="h3" sx={{ mt: 1.75, fontSize: '1.05rem' }}>
                  {step.title}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, lineHeight: 1.55 }}>
                  {step.text}
                </Typography>
              </Card>
            ))}
          </Box>
        </PageContainer>
      </Box>

      <CtaBanner
        eyebrow="Ready when you are"
        title="Stop guessing."
        accent="Start validating."
        description="Describe one food or beverage idea and get a complete plan in seconds — locally, with free data and optional AI."
        actions={
          <>
            <Button
              variant="contained"
              onClick={() => navigate('/sources')}
              startIcon={<LibraryBooksOutlinedIcon />}
              sx={{
                bgcolor: '#fff',
                color: tokens.primaryDeep,
                border: '1px solid #fff',
                '&:hover': { bgcolor: tokens.surfaceSoft },
              }}
            >
              Browse sources
            </Button>
            <Button
              variant="outlined"
              onClick={() => setDrawerOpen(true)}
              startIcon={<SettingsOutlinedIcon />}
              sx={{
                color: '#fff',
                borderColor: '#fff',
                '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.12)', color: '#fff' },
              }}
            >
              Configure AI
            </Button>
          </>
        }
      />
    </Box>
  );
}
