import { Box, CircularProgress, Stack, Typography } from '@mui/material';

/** Minimal loading view: spinner and one simple line of text. */
export function AnalysisProgress() {
  return (
    <Box sx={{ minHeight: 'calc(100vh - 64px)', display: 'grid', placeItems: 'center', px: 2 }}>
      <Stack spacing={1.75} sx={{ alignItems: 'center' }}>
        <CircularProgress size={28} />
        <Typography variant="body2" color="text.secondary">
          Analyzing your idea…
        </Typography>
      </Stack>
    </Box>
  );
}
