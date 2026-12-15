import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import RadioButtonUncheckedRoundedIcon from '@mui/icons-material/RadioButtonUncheckedRounded';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import { Box, Button, Card, Chip, CircularProgress, LinearProgress, Stack, Typography } from '@mui/material';
import { useAnalysisSessionStore } from '~/web/features/analysis/sessionStore';
import { PageContainer } from '~/web/components/ui/PageContainer';
import { tokens } from '~/web/app/theme';

export function AnalysisProgress() {
  const idea = useAnalysisSessionStore((state) => state.loadingIdea);
  const mode = useAnalysisSessionStore((state) => state.expectedMode);
  const steps = useAnalysisSessionStore((state) => state.steps);
  const cancel = useAnalysisSessionStore((state) => state.cancel);
  const done = steps.filter((step) => step.status === 'done').length;
  const progress = Math.round((done / Math.max(1, steps.length)) * 100);

  return (
    <PageContainer sx={{ py: { xs: 5, md: 9 }, display: 'flex', justifyContent: 'center' }}>
      <Card sx={{ width: '100%', maxWidth: 720, p: { xs: 2.75, sm: 4.5 }, borderRadius: 4, boxShadow: tokens.shadowLevel2 }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 2.5 }}>
          <Box
            sx={{
              width: 54,
              height: 54,
              borderRadius: 2,
              bgcolor: 'primary.main',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              flex: 'none',
            }}
          >
            <CircularProgress size={26} thickness={4} sx={{ color: '#fff' }} />
          </Box>
          <Box>
            <Typography variant="overline" color="text.secondary">
              Researching
            </Typography>
            <Typography variant="h4" sx={{ mt: 0.25 }}>
              Building your report…
            </Typography>
          </Box>
        </Stack>
        <Typography variant="body1" sx={{ fontStyle: 'italic', color: 'text.secondary', mb: 2 }}>
          “{idea}”
        </Typography>
        <Chip
          size="small"
          icon={<SmartToyOutlinedIcon sx={{ fontSize: 15 }} />}
          label={`Analysis mode: ${mode}`}
          variant="outlined"
          sx={{ mb: 2 }}
        />
        <LinearProgress variant="determinate" value={Math.max(6, progress)} sx={{ height: 8, mb: 3 }} />
        <Stack spacing={1}>
          {steps.map((step) => (
            <Box
              key={step.id}
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.5,
                p: 1.5,
                borderRadius: 2,
                border: '1px solid',
                borderColor: step.status === 'active' ? 'rgba(36,158,220,0.45)' : 'transparent',
                bgcolor: step.status === 'active' ? 'primary.light' : step.status === 'done' ? tokens.surfaceSoft : 'transparent',
              }}
            >
              <Box
                sx={{
                  mt: 0.1,
                  color: step.status === 'done' ? 'primary.main' : step.status === 'active' ? 'primary.main' : 'text.disabled',
                  display: 'flex',
                }}
              >
                {step.status === 'done' ? (
                  <CheckCircleRoundedIcon sx={{ fontSize: 19 }} />
                ) : step.status === 'active' ? (
                  <CircularProgress size={17} thickness={5} />
                ) : (
                  <RadioButtonUncheckedRoundedIcon sx={{ fontSize: 17 }} />
                )}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 700, color: step.status === 'pending' ? 'text.secondary' : 'text.primary' }}
                >
                  {step.title}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.15 }}>
                  {(step.status === 'active' || step.status === 'done') && step.detail ? step.detail : step.description}
                </Typography>
              </Box>
            </Box>
          ))}
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2.5, mb: 1.75, lineHeight: 1.5 }}>
          Live research usually finishes in a few seconds. With an AI provider it can take 15–90 seconds depending on the model.
          Don&apos;t close this tab.
        </Typography>
        <Button variant="outlined" color="secondary" size="small" startIcon={<CloseRoundedIcon />} onClick={cancel}>
          Cancel analysis
        </Button>
      </Card>
    </PageContainer>
  );
}
