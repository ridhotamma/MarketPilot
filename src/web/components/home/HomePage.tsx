import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import LibraryBooksOutlinedIcon from '@mui/icons-material/LibraryBooksOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import {
  Box,
  Button,
  Card,
  Container,
} from '@mui/material';
import { IdeaForm } from '~/web/components/home/IdeaForm';
import { useAnalysisStore } from '~/web/store/analysisStore';
import { useAppStore } from '~/web/store/appStore';
import { useSettingsStore } from '~/web/store/settingsStore';
import { navigate } from '~/web/router';
import { formatNumber } from '~/shared/format';
import { Stack, Typography } from '~/web/components/common/primitives';

const FEATURES = [
  { icon: <TrendingUpRoundedIcon />, title: 'Trends & signals', text: 'Food news, business media, Google Trends, and manual social signals filtered for your idea.' },
  { icon: <GroupsOutlinedIcon />, title: 'Who will buy', text: 'Buyer personas, needs, buying triggers, channels, and market-size context from official BPS data.' },
  { icon: <CalculateOutlinedIcon />, title: 'COGS, price & margin', text: 'An interactive calculator for ingredients, fees, break-even, price ladder, and three profit scenarios.' },
  { icon: <PlaceOutlinedIcon />, title: 'Strategic locations', text: 'All 30 Bandung districts scored on population, buyer fit, competition, rent, access, and delivery.' },
  { icon: <TaskAltRoundedIcon />, title: '30-day action plan', text: 'Low-cost validation experiments, weekly milestones, KPIs, and the risks to watch.' },
  { icon: <AutoAwesomeRoundedIcon />, title: 'Any AI provider', text: 'OpenAI, Gemini, Claude, OpenRouter, Groq, DeepSeek, Ollama, or any OpenAI-compatible endpoint.' },
];

export function HomePage() {
  const config = useAppStore((state) => state.config)!;
  const notify = useAppStore((state) => state.notify);
  const setDrawerOpen = useSettingsStore((state) => state.setDrawerOpen);
  const lastBrief = useAnalysisStore((state) => state.lastBrief);
  const lastReport = useAnalysisStore((state) => state.report);
  const analyze = useAnalysisStore((state) => state.analyze);

  const handleSubmit = async (brief: Parameters<typeof analyze>[0], refresh: boolean) => {
    const report = await analyze(brief, refresh);
    if (report) navigate(`/reports/${report.id}`);
    else if (useAnalysisStore.getState().analyzing) notify('Analysis is still running.', 'info');
  };

  return (
    <Box className="pp-fade-up">
      <Container maxWidth="lg" sx={{ pt: { xs: 4, md: 6.5 }, pb: { xs: 3, md: 4 } }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.02fr) minmax(0, 0.98fr)' }, gap: { xs: 4, lg: 6 }, alignItems: 'center' }}>
          <Box>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2, px: 1.5, py: 0.75, borderRadius: 99, border: '1px solid', borderColor: 'divider', bgcolor: 'rgba(255,252,246,0.8)', width: 'fit-content' }}>
              <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: 'secondary.main' }} className="pp-pulse" />
              <Typography variant="caption" fontWeight={750} color="primary.main">Free data · Any AI provider · No subscription</Typography>
            </Stack>
            <Typography variant="h1" sx={{ fontSize: { xs: '2.7rem', sm: '3.6rem', md: '4.3rem' }, lineHeight: 1.02, letterSpacing: '-0.035em' }}>
              What will you sell in{' '}
              <Box component="em" sx={{ fontStyle: 'italic', color: 'secondary.main', fontVariationSettings: "'SOFT' 60, 'WONK' 1", whiteSpace: 'nowrap' }}>
                Bandung?
              </Box>
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mt: 2.25, fontSize: { xs: '1rem', md: '1.06rem' }, maxWidth: 560 }}>
              Type one idea. PasarPilot scans free news, trend, and district data to show{' '}
              <Box component="span" sx={{ color: 'text.primary', fontWeight: 700 }}>who will buy</Box>,{' '}
              <Box component="span" sx={{ color: 'text.primary', fontWeight: 700 }}>what to charge</Box>,{' '}
              <Box component="span" sx={{ color: 'text.primary', fontWeight: 700 }}>what it costs</Box>, and{' '}
              <Box component="span" sx={{ color: 'text.primary', fontWeight: 700 }}>where to sell</Box>.
            </Typography>

            <Stack direction="row" spacing={{ xs: 2.5, sm: 4 }} sx={{ mt: 3.5, flexWrap: 'wrap', rowGap: 1.5 }}>
              {[
                { value: `${(config.city.population2024 / 1_000_000).toLocaleString('en-US', { maximumFractionDigits: 2 })}M`, label: 'residents in Bandung City' },
                { value: String(config.city.districtCount), label: 'districts scored' },
                { value: String(config.sources.filter((source) => source.engine !== 'reference').length), label: 'free data sources' },
              ].map((stat) => (
                <Box key={stat.label}>
                  <Typography sx={{ fontFamily: "'Fraunces Variable', Georgia, serif", fontSize: '1.75rem', fontWeight: 600, color: 'primary.main', lineHeight: 1.1 }}>{stat.value}</Typography>
                  <Typography variant="caption" color="text.secondary">{stat.label}</Typography>
                </Box>
              ))}
            </Stack>

            {lastReport ? (
              <Button variant="outlined" size="small" startIcon={<LibraryBooksOutlinedIcon />} endIcon={<ArrowForwardRoundedIcon />} onClick={() => navigate(`/reports/${lastReport.id}`)} sx={{ mt: 3, maxWidth: '100%' }}>
                <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: { xs: 210, sm: 340 } }}>
                  Open last report: {lastReport.brief.idea}
                </Box>
              </Button>
            ) : null}
          </Box>

          <IdeaForm config={config} initialBrief={lastBrief} onSubmit={(brief, refresh) => void handleSubmit(brief, refresh)} />
        </Box>
      </Container>

      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 } }}>
        <Box sx={{ textAlign: 'center', maxWidth: 680, mx: 'auto', mb: 3 }}>
          <Typography variant="overline" color="secondary.dark">What you get</Typography>
          <Typography variant="h3" sx={{ fontSize: { xs: '1.7rem', md: '2.15rem' }, mt: 0.5 }}>Not just an idea — numbers and next steps.</Typography>
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' }, gap: 1.75 }}>
          {FEATURES.map((feature) => (
            <Card key={feature.title} sx={{ p: 2.5, transition: 'transform 180ms ease, box-shadow 180ms ease', '&:hover': { transform: 'translateY(-3px)', boxShadow: '0 20px 42px -26px rgba(12,43,33,0.45)' } }}>
              <Box sx={{ width: 40, height: 40, borderRadius: '12px', bgcolor: 'primary.light', color: '#fff', display: 'grid', placeItems: 'center', mb: 1.5, '& svg': { fontSize: 21 } }}>
                {feature.icon}
              </Box>
              <Typography variant="subtitle1" fontWeight={750}>{feature.title}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{feature.text}</Typography>
            </Card>
          ))}
        </Box>
      </Container>

      <Container maxWidth="lg" sx={{ pt: 2, pb: { xs: 4, md: 6 } }}>
        <Box sx={{ p: { xs: 3, md: 4 }, borderRadius: 5, color: '#F7F1E3', background: 'radial-gradient(480px 300px at 94% 0%, rgba(233,169,58,0.25), transparent 65%), linear-gradient(135deg, #123D2E, #0C2B21)', boxShadow: '0 30px 60px -34px rgba(12,43,33,0.65)' }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.05fr) minmax(0, 0.95fr)' }, gap: 4, alignItems: 'center' }}>
            <Box>
              <Typography variant="overline" sx={{ color: '#E9A93A' }}>Free data, zero guesswork</Typography>
              <Typography variant="h3" sx={{ color: '#FFFDF7', fontSize: { xs: '1.7rem', md: '2.1rem' }, mt: 0.5 }}>
                Three steps from idea to a grounded report.
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(247,241,227,0.76)', mt: 1.25, maxWidth: 540 }}>
                {formatNumber(config.city.population2024)} residents across 30 districts, official BPS 2024 data, free RSS and Google News, Google Trends, OpenStreetMap POIs — plus optional AI, or a built-in local engine.
              </Typography>
              <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap sx={{ mt: 2.5 }}>
                <Button variant="contained" onClick={() => navigate('/sources')} startIcon={<LibraryBooksOutlinedIcon />} sx={{ bgcolor: '#FFF8EA', color: '#0C2B21', '&:hover': { bgcolor: '#fff' } }}>
                  Browse {config.sources.length} sources
                </Button>
                <Button variant="outlined" onClick={() => setDrawerOpen(true)} startIcon={<SettingsOutlinedIcon />} sx={{ color: '#F8F2E5', borderColor: 'rgba(255,255,255,0.35)', '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.08)' } }}>
                  Configure AI
                </Button>
              </Stack>
            </Box>
            <Stack spacing={1.25}>
              {[
                { num: '01', title: 'Describe the idea', text: 'Add channels, budget, and optional target price or manual social signals.' },
                { num: '02', title: 'The engine researches', text: 'News, trends, BPS district data, and OpenStreetMap POIs are collected and scored deterministically.' },
                { num: '03', title: 'Get an editable report', text: 'Buyers, COGS & pricing calculator, 30-district ranking, and a 30-day plan — with every source shown.' },
              ].map((step) => (
                <Box key={step.num} sx={{ display: 'flex', gap: 1.75, p: 1.75, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.13)' }}>
                  <Typography sx={{ fontFamily: "'Fraunces Variable', Georgia, serif", fontSize: '1.45rem', color: '#E9A93A', fontWeight: 600, lineHeight: 1.1, width: 34 }}>{step.num}</Typography>
                  <Box>
                    <Typography variant="subtitle2" fontWeight={750} color="#FFFDF7">{step.title}</Typography>
                    <Typography variant="caption" sx={{ color: 'rgba(247,241,227,0.7)' }}>{step.text}</Typography>
                  </Box>
                </Box>
              ))}
            </Stack>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
