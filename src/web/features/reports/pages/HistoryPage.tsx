import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import { Alert, Box, Button, Card, Chip, CircularProgress, IconButton, Stack, Typography } from '@mui/material';
import { formatCurrency, formatDate, formatPercent } from '~/shared/format';
import { SectionHeading } from '~/web/components/ui/SectionHeading';
import { PageContainer } from '~/web/components/ui/PageContainer';
import { CtaBanner } from '~/web/components/ui/CtaBanner';
import { navigate } from '~/web/app/router';
import { tokens } from '~/web/app/theme';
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
    <Box>
      <PageContainer sx={{ py: { xs: 5, md: 7.5 } }}>
        <SectionHeading
          eyebrow="Saved locally"
          title="Your research"
          accent="reports."
          subtitle="Stored in the local SQLite database on this machine — nothing is uploaded. Export JSON from a report for a permanent archive."
          action={
            <>
              <Button
                color="inherit"
                startIcon={<DeleteOutlineRoundedIcon />}
                disabled={reports.length === 0 || busy}
                onClick={() => {
                  if (window.confirm('Delete all saved reports from the local database?')) clearMutation.mutate();
                }}
              >
                Clear all
              </Button>
              <Button variant="contained" color="primary" startIcon={<AddRoundedIcon />} onClick={startNew} disableElevation>
                New analysis
              </Button>
            </>
          }
        />

        <Box sx={{ mt: 4 }}>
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
            <Box sx={{ py: 10, display: 'grid', placeItems: 'center' }}>
              <CircularProgress />
            </Box>
          ) : reports.length === 0 ? (
            <Card
              sx={{
                p: { xs: 4, md: 7 },
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 1.75,
                borderStyle: 'dashed',
                boxShadow: 'none',
              }}
            >
              <Box
                sx={{
                  width: 54,
                  height: 54,
                  borderRadius: 2,
                  bgcolor: 'primary.main',
                  color: '#fff',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <HistoryRoundedIcon />
              </Box>
              <Typography variant="h4">No saved reports yet</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 480 }}>
                Start with one idea. Completed reports appear here automatically and can be reopened or exported at any time.
              </Typography>
              <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={startNew} sx={{ mt: 1 }}>
                Start your first analysis
              </Button>
            </Card>
          ) : (
            <Box
              sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2.5 }}
            >
              {reports.map((report) => (
                <Card
                  key={report.id}
                  sx={{
                    p: 3.25,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1.75,
                    transition: 'box-shadow 160ms ease, transform 160ms ease',
                    '&:hover': { transform: 'translateY(-2px)', boxShadow: tokens.shadowLevel1 },
                  }}
                >
                  <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
                    >
                      <HistoryRoundedIcon sx={{ fontSize: 14 }} /> {formatDate(report.createdAt, { withTime: true })}
                    </Typography>
                    <Chip
                      size="small"
                      color={report.overallScore >= 65 ? 'primary' : 'default'}
                      label={`Score ${report.overallScore}/100 · ${report.overallLabel}`}
                    />
                  </Stack>
                  <Typography variant="h5" component="h3" sx={{ fontSize: '1.4rem', lineHeight: 1.12 }}>
                    {report.idea}
                  </Typography>
                  <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                    <Chip size="small" variant="outlined" label={report.categoryLabel} />
                    <Chip size="small" variant="outlined" label={report.city} />
                    <Chip size="small" variant="outlined" label={`Budget ${formatCurrency(report.budget, { compact: true })}`} />
                    <Chip
                      size="small"
                      variant={report.aiStatus === 'ai' ? 'filled' : 'outlined'}
                      color={report.aiStatus === 'ai' ? 'primary' : 'default'}
                      label={
                        report.aiStatus === 'ai'
                          ? `AI · ${report.providerName ?? 'Provider'}`
                          : report.aiStatus === 'local-fallback'
                            ? 'Local fallback'
                            : 'Local engine'
                      }
                    />
                  </Stack>
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                      gap: 1.25,
                      py: 1.5,
                      borderTop: `1px solid ${tokens.hairlineSoft}`,
                      borderBottom: `1px solid ${tokens.hairlineSoft}`,
                    }}
                  >
                    {[
                      { label: 'Price', value: formatCurrency(report.recommendedPrice) },
                      { label: 'Gross margin', value: formatPercent(report.grossMarginPct) },
                      {
                        label: 'Monthly profit',
                        value: formatCurrency(report.baseMonthlyProfit, { compact: true }),
                        color: report.baseMonthlyProfit < 0 ? 'error.main' : undefined,
                      },
                      { label: 'Top district', value: report.topDistrict },
                    ].map((item) => (
                      <Box key={item.label} sx={{ minWidth: 0 }}>
                        <Typography variant="overline" color="text.secondary" sx={{ display: 'block', fontSize: '0.62rem' }}>
                          {item.label}
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: item.color, overflowWrap: 'anywhere' }}>
                          {item.value}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                  <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mt: 'auto' }}>
                    <Button
                      variant="contained"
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
                      <DeleteOutlineRoundedIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </Stack>
                </Card>
              ))}
            </Box>
          )}
        </Box>
      </PageContainer>

      <CtaBanner
        eyebrow="Keep testing ideas"
        title="One idea in."
        accent="A clear next step out."
        description="Every report is saved locally so you can compare concepts and revisit your numbers over time."
        actions={
          <Button
            variant="contained"
            startIcon={<AddRoundedIcon />}
            onClick={startNew}
            sx={{
              bgcolor: '#fff',
              color: tokens.primaryDeep,
              border: '1px solid #fff',
              '&:hover': { bgcolor: tokens.surfaceSoft },
            }}
          >
            Start new analysis
          </Button>
        }
      />
    </Box>
  );
}
