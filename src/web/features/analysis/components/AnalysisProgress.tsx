import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import RadioButtonUncheckedRoundedIcon from '@mui/icons-material/RadioButtonUncheckedRounded';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import { Box, Button, Card, Chip, CircularProgress, LinearProgress, Stack, Typography } from '@mui/material';
import { useAnalysisSessionStore } from '~/web/features/analysis/sessionStore';
import { PageContainer } from '~/web/components/ui/PageContainer';

export function AnalysisProgress() {
  const idea = useAnalysisSessionStore((state) => state.loadingIdea);
  const mode = useAnalysisSessionStore((state) => state.expectedMode);
  const steps = useAnalysisSessionStore((state) => state.steps);
  const cancel = useAnalysisSessionStore((state) => state.cancel);
  const done = steps.filter((step) => step.status === 'done').length;
  const progress = Math.round((done / Math.max(1, steps.length)) * 100);

  return (
    <PageContainer sx={{ py: { xs: 3, md: 4.5 }, display: 'flex', justifyContent: 'center' }}>
      <Card sx={{ width: '100%', maxWidth: 560, p: { xs: 2.25, sm: 3 }, borderRadius: 3 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 1.25 }}>
          <Box
            sx={{
              width: 32,
              height: 32,
              borderRadius: 1.5,
              bgcolor: 'primary.light',
              display: 'grid',
              placeItems: 'center',
              flex: 'none',
            }}
          >
            <CircularProgress size={18} thickness={5} />
          </Box>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography
              component="h2"
              sx={{ fontFamily: "'Figtree Variable', Figtree, sans-serif", fontWeight: 800, fontSize: '1rem', lineHeight: 1.25 }}
            >
              Building your report…
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.72rem' }}
            >
              {idea}
            </Typography>
          </Box>
        </Stack>

        <Chip
          size="small"
          icon={<SmartToyOutlinedIcon sx={{ fontSize: 13 }} />}
          label={mode}
          variant="outlined"
          sx={{ mb: 1.5, maxWidth: '100%' }}
        />
        <LinearProgress variant="determinate" value={Math.max(6, progress)} sx={{ height: 5, mb: 2 }} />

        <Stack spacing={0.75}>
          {steps.map((step) => (
            <Box
              key={step.id}
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.25,
                p: 1,
                borderRadius: 1.5,
                bgcolor: step.status === 'active' ? 'primary.light' : 'transparent',
              }}
            >
              <Box sx={{ mt: 0.15, color: step.status === 'pending' ? 'text.disabled' : 'primary.main', display: 'flex' }}>
                {step.status === 'done' ? (
                  <CheckCircleRoundedIcon sx={{ fontSize: 16 }} />
                ) : step.status === 'active' ? (
                  <CircularProgress size={14} thickness={5} />
                ) : (
                  <RadioButtonUncheckedRoundedIcon sx={{ fontSize: 15 }} />
                )}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    color: step.status === 'pending' ? 'text.secondary' : 'text.primary',
                  }}
                >
                  {step.title}
                </Typography>
                {(step.status === 'active' || step.status === 'done') && (step.detail || step.description) ? (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.1, fontSize: '0.68rem' }}>
                    {step.detail || step.description}
                  </Typography>
                ) : null}
              </Box>
            </Box>
          ))}
        </Stack>

        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1.5, mt: 2, flexWrap: 'wrap' }}>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }}>
            Usually seconds · up to 90s with AI
          </Typography>
          <Button variant="outlined" color="secondary" size="small" startIcon={<CloseRoundedIcon />} onClick={cancel}>
            Cancel analysis
          </Button>
        </Stack>
      </Card>
    </PageContainer>
  );
}
