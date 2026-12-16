import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import { Box, Button, Card, IconButton, Stack, Typography } from '@mui/material';
import { formatAmount, formatDate, formatPercent } from '~/shared/format';
import { navigate } from '~/web/app/router';
import { PageContainer } from '~/web/components/ui/PageContainer';
import { PageHeader } from '~/web/components/ui/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '~/web/components/ui/StateViews';
import { useAnalysisSessionStore } from '~/web/features/analysis/sessionStore';
import { useClearReportsMutation, useDeleteReportMutation } from '~/web/features/reports/mutations';
import { useReportsQuery } from '~/web/features/reports/queries';

export function HistoryPage() {
  const { data: reports = [], isLoading, isError, error, refetch } = useReportsQuery();
  const deleteMutation = useDeleteReportMutation();
  const clearMutation = useClearReportsMutation();
  const busy = deleteMutation.isPending || clearMutation.isPending;

  const startNew = () => {
    useAnalysisSessionStore.getState().clearBrief();
    navigate('/');
  };

  return (
    <PageContainer sx={{ py: { xs: 3, md: 4.5 }, pb: { xs: 6, md: 8 } }}>
      <PageHeader
        title="History"
        subtitle={reports.length > 0 ? `${reports.length} saved ${reports.length === 1 ? 'report' : 'reports'}` : undefined}
        actions={
          reports.length > 0 ? (
            <>
              <Button
                color="inherit"
                disabled={busy}
                onClick={() => {
                  if (window.confirm('Delete all saved reports from the local database?')) clearMutation.mutate();
                }}
              >
                Clear all
              </Button>
              <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={startNew}>
                New analysis
              </Button>
            </>
          ) : undefined
        }
      />

      {isLoading ? (
        <LoadingState label="Loading history…" />
      ) : isError ? (
        <ErrorState error={error} title="Could not load history" onRetry={() => void refetch()} />
      ) : reports.length === 0 ? (
        <EmptyState
          art="empty"
          title="No reports yet"
          text="Run your first analysis and it will be saved here."
          action={
            <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={startNew}>
              New analysis
            </Button>
          }
        />
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
            gap: 2,
          }}
        >
          {reports.map((report) => (
            <Card
              key={report.id}
              sx={{
                p: 2.25,
                display: 'flex',
                flexDirection: 'column',
                gap: 1.5,
                minWidth: 0,
                transition: 'border-color 140ms ease',
                '&:hover': { borderColor: 'rgba(0,117,222,0.45)' },
              }}
            >
              <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    component="h2"
                    sx={{ fontSize: '0.95rem', fontWeight: 600, lineHeight: 1.4, color: 'text.primary' }}
                  >
                    {report.idea}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.35 }}>
                    {report.categoryLabel} · {report.location} · {formatDate(report.createdAt)}
                  </Typography>
                </Box>
                <IconButton
                  size="small"
                  aria-label="Delete report"
                  disabled={busy}
                  onClick={() => deleteMutation.mutate(report.id)}
                  sx={{ color: 'text.disabled', mt: -0.5, mr: -0.75, '&:hover': { color: 'error.main' } }}
                >
                  <DeleteOutlineRoundedIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Stack>

              <Stack direction="row" spacing={2.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {[
                  { label: 'Score', value: `${report.overallScore}/100` },
                  { label: 'Price', value: formatAmount(report.recommendedPrice) },
                  { label: 'Margin', value: formatPercent(report.grossMarginPct) },
                  { label: 'Top area', value: report.topArea },
                ].map((item) => (
                  <Box key={item.label} sx={{ minWidth: 0 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      {item.label}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500, overflowWrap: 'anywhere' }}>
                      {item.value}
                    </Typography>
                  </Box>
                ))}
              </Stack>

              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1, mt: 'auto' }}>
                <Typography variant="caption" color="text.secondary">
                  {report.aiStatus === 'ai'
                    ? `AI · ${report.providerName ?? 'Provider'}`
                    : report.aiStatus === 'local-fallback'
                      ? 'Local fallback'
                      : 'Local engine'}
                </Typography>
                <Button
                  variant="outlined"
                  endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />}
                  onClick={() => navigate(`/reports/${report.id}`)}
                >
                  Open report
                </Button>
              </Stack>
            </Card>
          ))}
        </Box>
      )}
    </PageContainer>
  );
}
