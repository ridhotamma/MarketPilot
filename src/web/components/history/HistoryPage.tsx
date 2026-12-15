import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Container,
  IconButton,
} from '@mui/material';
import { useEffect } from 'react';
import { formatCurrency, formatDate, formatPercent } from '~/shared/format';
import { SectionHeading } from '~/web/components/common/SectionHeading';
import { navigate } from '~/web/router';
import { useAnalysisStore } from '~/web/store/analysisStore';
import { useAppStore } from '~/web/store/appStore';
import { useReportsStore } from '~/web/store/reportsStore';
import { Stack, Typography } from '~/web/components/common/primitives';

export function HistoryPage() {
  const reports = useReportsStore((state) => state.reports);
  const loading = useReportsStore((state) => state.loading);
  const loaded = useReportsStore((state) => state.loaded);
  const error = useReportsStore((state) => state.error);
  const fetchAll = useReportsStore((state) => state.fetchAll);
  const remove = useReportsStore((state) => state.remove);
  const clearAll = useReportsStore((state) => state.clearAll);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const startNew = () => {
    useAnalysisStore.setState({ lastBrief: null });
    navigate('/');
  };

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 5.5 } }} className="pp-fade-up">
      <SectionHeading
        eyebrow="Saved locally"
        title="Your research reports"
        subtitle="Stored in the local SQLite database on this machine — nothing is uploaded. Export JSON from a report for a permanent archive."
        action={
          <>
            <Button
              color="inherit"
              startIcon={<DeleteOutlineRoundedIcon />}
              disabled={reports.length === 0}
              onClick={() => { if (window.confirm('Delete all saved reports from the local database?')) void clearAll(); }}
            >
              Clear all
            </Button>
            <Button variant="contained" color="secondary" startIcon={<AddRoundedIcon />} onClick={startNew}>New analysis</Button>
          </>
        }
      />

      <Box sx={{ mt: 3 }}>
        {error ? <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => void fetchAll()}>Retry</Button>} sx={{ mb: 2 }}>{error}</Alert> : null}

        {loading && !loaded ? (
          <Box sx={{ py: 8, display: 'grid', placeItems: 'center' }}><CircularProgress /></Box>
        ) : reports.length === 0 ? (
          <Card sx={{ p: { xs: 4, md: 6 }, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5, borderStyle: 'dashed' }}>
            <Box sx={{ width: 52, height: 52, borderRadius: '16px', bgcolor: 'primary.light', color: '#fff', display: 'grid', placeItems: 'center' }}><HistoryRoundedIcon /></Box>
            <Typography variant="h4" sx={{ fontSize: '1.7rem' }}>No saved reports yet</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 480 }}>
              Start with one idea. Completed reports appear here automatically and can be reopened or exported at any time.
            </Typography>
            <Button variant="contained" color="secondary" startIcon={<AddRoundedIcon />} onClick={startNew} sx={{ mt: 1 }}>Start your first analysis</Button>
          </Card>
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
            {reports.map((report) => (
              <Card key={report.id} sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 1.5, transition: 'box-shadow 180ms ease, transform 180ms ease', '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 22px 46px -30px rgba(12,43,33,0.45)' } }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} flexWrap="wrap" useFlexGap>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                    <HistoryRoundedIcon sx={{ fontSize: 14 }} /> {formatDate(report.createdAt, { withTime: true })}
                  </Typography>
                  <Chip size="small" color={report.overallScore >= 65 ? 'success' : report.overallScore >= 55 ? 'warning' : 'default'} label={`Score ${report.overallScore}/100 · ${report.overallLabel}`} />
                </Stack>
                <Typography variant="h5" sx={{ fontSize: '1.35rem', lineHeight: 1.25 }}>{report.idea}</Typography>
                <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                  <Chip size="small" variant="outlined" label={report.categoryLabel} />
                  <Chip size="small" variant="outlined" label={report.city} />
                  <Chip size="small" variant="outlined" label={`Budget ${formatCurrency(report.budget, { compact: true })}`} />
                  <Chip size="small" variant="outlined" color={report.aiStatus === 'ai' ? 'primary' : 'default'} label={report.aiStatus === 'ai' ? `AI · ${report.providerName ?? 'Provider'}` : report.aiStatus === 'local-fallback' ? 'Local fallback' : 'Local engine'} />
                </Stack>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 1, py: 1.25, borderTop: '1px dashed', borderBottom: '1px dashed', borderColor: 'divider' }}>
                  {[
                    { label: 'Price', value: formatCurrency(report.recommendedPrice) },
                    { label: 'Gross margin', value: formatPercent(report.grossMarginPct) },
                    { label: 'Monthly profit (base)', value: formatCurrency(report.baseMonthlyProfit, { compact: true }), color: report.baseMonthlyProfit < 0 ? 'error.main' : undefined },
                    { label: 'Top district', value: report.topDistrict },
                  ].map((item) => (
                    <Box key={item.label} sx={{ minWidth: 0 }}>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: '0.66rem', fontWeight: 750, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{item.label}</Typography>
                      <Typography variant="body2" fontWeight={750} sx={{ color: item.color, overflowWrap: 'anywhere' }}>{item.value}</Typography>
                    </Box>
                  ))}
                </Box>
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 'auto' }}>
                  <Button variant="contained" size="small" endIcon={<ArrowForwardRoundedIcon />} onClick={() => navigate(`/reports/${report.id}`)}>Open report</Button>
                  <IconButton size="small" aria-label="Delete report" onClick={() => void remove(report.id)} sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}>
                    <DeleteOutlineRoundedIcon sx={{ fontSize: 18 }} />
                  </IconButton>
                </Stack>
              </Card>
            ))}
          </Box>
        )}
        {loading && loaded ? <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 2 }}><CircularProgress size={14} /><Typography variant="caption" color="text.secondary">Refreshing…</Typography></Stack> : null}
      </Box>
    </Container>
  );
}
