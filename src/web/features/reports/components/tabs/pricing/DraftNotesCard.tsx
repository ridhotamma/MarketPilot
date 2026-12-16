import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { Box, Card, Stack, Typography } from '@mui/material';
import type { AnalysisReport } from '~/shared/types';

export function DraftNotesCard({ economics }: { economics: AnalysisReport['economics'] }) {
  return (
    <Card sx={{ p: 2.5, bgcolor: '#fafafa' }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.4 }}>
        <InfoOutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
        <Typography variant="h6">Draft notes & assumptions</Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary">
        {economics.draftNotes || 'Cost draft from the business-model template.'}
      </Typography>
      {economics.draftAssumptions.length > 0 ? (
        <Box component="ul" sx={{ m: 0, mt: 1, pl: 2.25, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {economics.draftAssumptions.map((assumption, index) => (
            <li key={index}>
              <Typography variant="caption" color="text.secondary">
                {assumption}
              </Typography>
            </li>
          ))}
        </Box>
      ) : null}
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
        Cost inputs are planning estimates and vary by supplier and region. Verify 2–3 real quotes before fixing the final price.
      </Typography>
    </Card>
  );
}
