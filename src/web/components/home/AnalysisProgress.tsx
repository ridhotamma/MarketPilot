import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import RadioButtonUncheckedRoundedIcon from '@mui/icons-material/RadioButtonUncheckedRounded';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import {
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Container,
  LinearProgress,
} from '@mui/material';
import { useAnalysisStore } from '~/web/store/analysisStore';
import { Stack, Typography } from '~/web/components/common/primitives';

export function AnalysisProgress() {
  const idea = useAnalysisStore((state) => state.loadingIdea);
  const mode = useAnalysisStore((state) => state.expectedMode);
  const steps = useAnalysisStore((state) => state.steps);
  const cancel = useAnalysisStore((state) => state.cancel);
  const done = steps.filter((step) => step.status === 'done').length;
  const progress = Math.round((done / Math.max(1, steps.length)) * 100);

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 4, md: 8 } }}>
      <Card className="pp-fade-up" sx={{ p: { xs: 2.75, sm: 4 }, borderRadius: 5, boxShadow: '0 32px 70px -34px rgba(12,43,33,0.5)', textAlign: 'left' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2.25 }}>
          <Box sx={{ width: 54, height: 54, borderRadius: '18px', bgcolor: '#0C2B21', color: '#F5C35B', display: 'grid', placeItems: 'center', flex: 'none' }}>
            <CircularProgress size={26} thickness={4} sx={{ color: '#F5C35B' }} />
          </Box>
          <Box>
            <Typography variant="overline" color="secondary.dark">Researching</Typography>
            <Typography variant="h4" sx={{ fontSize: { xs: '1.45rem', md: '1.75rem' }, mt: 0.1 }}>Building your report…</Typography>
          </Box>
        </Box>
        <Typography sx={{ fontFamily: "'Fraunces Variable', Georgia, serif", fontStyle: 'italic', fontSize: '1.05rem', color: 'text.secondary', lineHeight: 1.45, mb: 1.5 }}>
          “{idea}”
        </Typography>
        <Chip size="small" icon={<SmartToyOutlinedIcon sx={{ fontSize: 15 }} />} label={`Analysis mode: ${mode}`} variant="outlined" sx={{ mb: 2 }} />
        <LinearProgress variant="determinate" value={Math.max(6, progress)} sx={{ height: 8, borderRadius: 99, bgcolor: 'rgba(23,37,30,0.08)', '& .MuiLinearProgress-bar': { borderRadius: 99, background: 'linear-gradient(90deg, #15503B, #2F7A5D, #E9A93A)' }, mb: 2.5 }} />
        <Stack spacing={1}>
          {steps.map((step) => (
            <Box
              key={step.id}
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.5,
                p: 1.4,
                borderRadius: 3,
                border: '1px solid',
                borderColor: step.status === 'active' ? 'rgba(21,80,59,0.25)' : 'transparent',
                bgcolor: step.status === 'active' ? 'rgba(228,239,231,0.55)' : step.status === 'done' ? 'rgba(255,253,248,0.6)' : 'transparent',
              }}
            >
              <Box sx={{ mt: 0.15, color: step.status === 'done' ? 'success.main' : step.status === 'active' ? 'primary.main' : 'grey.400', display: 'flex' }}>
                {step.status === 'done' ? <CheckCircleRoundedIcon sx={{ fontSize: 19 }} /> : step.status === 'active' ? <CircularProgress size={17} thickness={5} /> : <RadioButtonUncheckedRoundedIcon sx={{ fontSize: 17 }} />}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" fontWeight={step.status === 'pending' ? 600 : 750} color={step.status === 'pending' ? 'text.secondary' : 'text.primary'}>
                  {step.title}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.1 }}>
                  {(step.status === 'active' || step.status === 'done') && step.detail ? step.detail : step.description}
                </Typography>
              </Box>
            </Box>
          ))}
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2.5, mb: 1.5 }}>
          Live research usually finishes in a few seconds. With an AI provider it can take 15–90 seconds depending on the model. Don't close this tab.
        </Typography>
        <Button variant="outlined" color="inherit" size="small" startIcon={<CloseRoundedIcon />} onClick={cancel}>Cancel analysis</Button>
      </Card>
    </Container>
  );
}
