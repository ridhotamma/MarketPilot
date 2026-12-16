import { Box, Button, Card, List, ListItemButton, ListItemText, Stack, Typography } from '@mui/material';
import type { IdeaBrief } from '~/shared/types';
import { formatDate } from '~/shared/format';
import { navigate } from '~/web/app/router';
import { PageContainer } from '~/web/components/ui/PageContainer';
import { PageHeader } from '~/web/components/ui/PageHeader';
import { IdeaForm } from '~/web/features/analysis/components/IdeaForm';
import { useAnalyzeMutation } from '~/web/features/analysis/mutations';
import { useAnalysisSessionStore } from '~/web/features/analysis/sessionStore';
import { useConfigQuery } from '~/web/features/config/queries';
import { useReportsQuery } from '~/web/features/reports/queries';

export function HomePage() {
  const config = useConfigQuery().data!;
  const reports = useReportsQuery().data ?? [];
  const lastBrief = useAnalysisSessionStore((state) => state.lastBrief);
  const analyzeMutation = useAnalyzeMutation();

  const handleSubmit = async (brief: IdeaBrief, refresh: boolean) => {
    const report = await analyzeMutation.mutateAsync({ brief, refresh }).catch(() => null);
    if (report) {
      useAnalysisSessionStore.getState().complete(report);
      navigate(`/reports/${report.id}`);
    }
  };

  return (
    <PageContainer sx={{ py: { xs: 3, md: 4.5 }, maxWidth: 760 }}>
      <PageHeader title="New analysis" subtitle="Describe an idea and where you want to test it." />

      <IdeaForm config={config} initialBrief={lastBrief} onSubmit={(brief, refresh) => void handleSubmit(brief, refresh)} />

      {reports.length > 0 ? (
        <Box sx={{ mt: 4 }}>
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="subtitle2" color="text.secondary">
              Recent reports
            </Typography>
            <Button variant="text" onClick={() => navigate('/history')}>
              View all
            </Button>
          </Stack>
          <Card>
            <List disablePadding>
              {reports.slice(0, 3).map((report, index) => (
                <ListItemButton
                  key={report.id}
                  onClick={() => navigate(`/reports/${report.id}`)}
                  sx={{
                    py: 1.5,
                    px: 2,
                    borderRadius: 0,
                    borderTop: index === 0 ? 'none' : '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <ListItemText
                    primary={report.idea}
                    secondary={`${report.categoryLabel} · ${report.location} · ${formatDate(report.createdAt)}`}
                    slotProps={{
                      primary: {
                        variant: 'body2',
                        sx: {
                          fontWeight: 500,
                          color: 'text.primary',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        },
                      },
                      secondary: { variant: 'caption', color: 'text.secondary' },
                    }}
                  />
                  <Typography sx={{ fontWeight: 600, fontSize: '0.84rem', ml: 2, color: 'text.secondary' }}>
                    {report.overallScore}
                  </Typography>
                </ListItemButton>
              ))}
            </List>
          </Card>
        </Box>
      ) : null}
    </PageContainer>
  );
}
