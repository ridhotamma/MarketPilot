import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { Card, Stack, Typography } from '@mui/material';
import type { AnalysisReport } from '~/shared/types';
import { BulletList } from '~/web/components/ui/BulletList';

export function DraftNotesCard({ economics }: { economics: AnalysisReport['economics'] }) {
  return (
    <Card sx={{ p: 2.25, bgcolor: 'background.default' }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.4 }}>
        <InfoOutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
        <Typography variant="h6">Draft notes & assumptions</Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary">
        {economics.draftNotes || 'Cost draft from the business-model template.'}
      </Typography>
      {economics.draftAssumptions.length > 0 ? <BulletList items={economics.draftAssumptions} sx={{ mt: 1 }} /> : null}
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
        Cost inputs are planning estimates and vary by supplier and region. Verify 2–3 real quotes before fixing the final price.
      </Typography>
    </Card>
  );
}
