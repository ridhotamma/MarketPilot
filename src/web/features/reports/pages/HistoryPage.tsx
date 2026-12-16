import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import { Alert, Box, Button, Card, Chip, CircularProgress, IconButton, Stack, Typography } from '@mui/material';
import { formatAmount, formatDate, formatPercent } from '~/shared/format';
import { navigate } from '~/web/app/router';
import { PageContainer } from '~/web/components/ui/PageContainer';
import { PageHeader } from '~/web/components/ui/PageHeader';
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
    <PageContainer sx={{ py: { xs: 2.5, md: 3.5 }, pb: { xs: 4, md: 5 } }}>
      <PageHeader
        title="History"
        subtitle={`${reports.length} saved ${reports.length === 1 ? 'report' : 'reports'} · stored locally`}
        actions={
          <>
            <Button
              size="small"
              color="inherit"
              startIcon={<DeleteOutlineRoundedIcon />}
              disabled={reports.length === 0 || busy}
              onClick={() => {
                if (window.confirm('Delete all saved reports from the local database?')) clearMutation.mutate();
              }}
            >
              Clear all
            </Button>
            <Button size="small" variant="contained" startIcon={<AddRoundedIcon />} onClick={startNew}>
              New analysis
            </Button>
          </>
        }
      />

      {isError ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void refetch()}>
              Retry
            </Button>
          }
          sx={{ mb: 2 }}
        >
          {error instanceof Error ? error.message : 'Failed to load saved reports.'}
        </Alert>
      ) : null}

      {isLoading ? (
        <Box sx={{ py: 8, display: 'grid', placeItems: 'center' }}>
          <CircularProgress size={26} />
        </Box>
      ) : reports.length === 0 ? (
        <Card
          sx={{
            p: { xs: 3, sm: 5 },
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 1.25,
            borderStyle: 'dashed',
          }}
        >
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 1.5,
              bgcolor: 'primary.light',
              color: 'primary.main',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <HistoryRoundedIcon sx={{ fontSize: 20 }} />
          </Box>
          <Typography variant="h5">No reports yet</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 380, fontSize: '0.82rem' }}>
            Run your first analysis and it will appear here automatically.
          </Typography>
          <Button size="small" variant="contained" startIcon={<AddRoundedIcon />} onClick={startNew} sx={{ mt: 0.5 }}>
            Start analysis
          </Button>
        </Card>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(3, minmax(0, 1fr))' },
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
                gap: 1.25,
                minWidth: 0,
                transition: 'border-color 140ms ease',
                '&:hover': { borderColor: 'primary.main' },
              }}
            >
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }}>
                  {formatDate(report.createdAt, { withTime: true })}
                </Typography>
                <Chip
                  size="small"
                  color={report.overallScore >= 65 ? 'primary' : 'default'}
                  label={`${report.overallScore}/100 · ${report.overallLabel}`}
                />
              </Stack>

              <Typography
                component="h2"
                sx={{
                  fontFamily: "'Figtree Variable', Figtree, sans-serif",
                  fontWeight: 800,
                  fontSize: '0.98rem',
                  lineHeight: 1.35,
                }}
              >
                {report.idea}
              </Typography>

              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                {report.categoryLabel} · {report.location} · {formatAmount(report.budget, { compact: true })} budget ·{' '}
                {report.aiStatus === 'ai'
                  ? `AI · ${report.providerName ?? 'Provider'}`
                  : report.aiStatus === 'local-fallback'
                    ? 'Local fallback'
                    : 'Local engine'}
              </Typography>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: 1.25,
                  py: 1.25,
                  borderTop: '1px solid',
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                }}
              >
                {[
                  { label: 'Price', value: formatAmount(report.recommendedPrice) },
                  { label: 'Margin', value: formatPercent(report.grossMarginPct) },
                  { label: 'Top area', value: report.topArea },
                ].map((item) => (
                  <Box key={item.label} sx={{ minWidth: 0 }}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: 'block', fontSize: '0.62rem', lineHeight: 1.25 }}
                    >
                      {item.label}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.76rem', overflowWrap: 'anywhere' }}>
                      {item.value}
                    </Typography>
                  </Box>
                ))}
              </Box>

              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mt: 'auto' }}>
                <Button
                  variant="outlined"
                  size="small"
                  endIcon={<ArrowForwardRoundedIcon />}
                  onClick={() => navigate(`/reports/${report.id}`)}
                >
                  Open report
                </Button>
                <IconButton
                  size="small"
                  aria-label="Delete report"
                  disabled={busy}
                  onClick={() => deleteMutation.mutate(report.id)}
                  sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}
                >
                  <DeleteOutlineRoundedIcon sx={{ fontSize: 17 }} />
                </IconButton>
              </Stack>
            </Card>
          ))}
        </Box>
      )}
    </PageContainer>
  );
}
