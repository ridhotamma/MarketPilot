import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import { Box, Button, Card, Stack, Typography } from '@mui/material';
import type { IdeaBrief } from '~/shared/types';
import { formatDate } from '~/shared/format';
import { navigate } from '~/web/app/router';
import { displayFont, tokens } from '~/web/app/theme';
import { PageContainer } from '~/web/components/ui/PageContainer';
import { PageHeader } from '~/web/components/ui/PageHeader';
import { IdeaForm } from '~/web/features/analysis/components/IdeaForm';
import { useAnalyzeMutation } from '~/web/features/analysis/mutations';
import { useAnalysisSessionStore } from '~/web/features/analysis/sessionStore';
import { useConfigQuery } from '~/web/features/config/queries';
import { useReportsQuery } from '~/web/features/reports/queries';

const INCLUDED = [
  { icon: <TrendingUpRoundedIcon />, label: 'Market signals & trends' },
  { icon: <GroupsOutlinedIcon />, label: 'Buyers, personas & positioning' },
  { icon: <CalculateOutlinedIcon />, label: 'Pricing, COGS & margin calculator' },
  { icon: <PlaceOutlinedIcon />, label: '30-district location ranking' },
  { icon: <TaskAltRoundedIcon />, label: '30-day validation action plan' },
];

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

  const freeSources = config.sources.filter((source) => source.engine !== 'reference').length;
  const stats = [
    {
      value: `${(config.city.population2024 / 1_000_000).toLocaleString('en-US', { maximumFractionDigits: 2 })}M`,
      label: 'Residents',
    },
    { value: String(config.city.districtCount), label: 'Districts' },
    { value: String(freeSources), label: 'Free sources' },
    { value: 'IDR 0', label: 'Data cost' },
  ];

  return (
    <PageContainer sx={{ py: { xs: 2.5, md: 3.5 }, pb: { xs: 4, md: 5 } }}>
      <PageHeader
        title="New analysis"
        subtitle={`Describe one food or beverage idea. ${config.city.name} · BPS 2024 data · free sources.`}
      />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.65fr) minmax(300px, 1fr)' },
          gap: { xs: 2.5, lg: 3 },
          alignItems: 'start',
        }}
      >
        <IdeaForm config={config} initialBrief={lastBrief} onSubmit={(brief, refresh) => void handleSubmit(brief, refresh)} />

        <Stack spacing={2.5} sx={{ minWidth: 0 }}>
          <Card sx={{ p: 2.25 }}>
            <Typography variant="overline" color="text.secondary" sx={{ display: 'block', mb: 1.5, fontSize: '0.62rem' }}>
              Snapshot
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1.5 }}>
              {stats.map((stat) => (
                <Box key={stat.label} sx={{ minWidth: 0 }}>
                  <Typography
                    sx={{ fontFamily: displayFont, fontWeight: 800, fontSize: '1.25rem', lineHeight: 1.1, color: 'text.primary' }}
                  >
                    {stat.value}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }}>
                    {stat.label}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Card>

          <Card sx={{ p: 2.25 }}>
            <Typography variant="overline" color="text.secondary" sx={{ display: 'block', mb: 1.25, fontSize: '0.62rem' }}>
              Every report includes
            </Typography>
            <Stack spacing={1}>
              {INCLUDED.map((item) => (
                <Stack key={item.label} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', color: 'primary.main', '& svg': { fontSize: 16 } }}>{item.icon}</Box>
                  <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>
                    {item.label}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Card>

          <Card sx={{ p: 2.25 }}>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: reports.length > 0 ? 1 : 0 }}>
              <Typography variant="overline" color="text.secondary" sx={{ fontSize: '0.62rem' }}>
                Recent reports
              </Typography>
              {reports.length > 0 ? (
                <Button size="small" onClick={() => navigate('/history')} sx={{ minHeight: 24, p: 0, fontSize: '0.66rem' }}>
                  View all
                </Button>
              ) : null}
            </Stack>
            {reports.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                No reports yet — your first analysis will appear here.
              </Typography>
            ) : (
              <Stack spacing={0.25}>
                {reports.slice(0, 4).map((report) => (
                  <Box
                    key={report.id}
                    component="button"
                    type="button"
                    onClick={() => navigate(`/reports/${report.id}`)}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.25,
                      width: '100%',
                      p: 1,
                      mx: -1,
                      border: 0,
                      borderRadius: 1.5,
                      bgcolor: 'transparent',
                      cursor: 'pointer',
                      textAlign: 'left',
                      font: 'inherit',
                      color: 'inherit',
                      '&:hover': { bgcolor: tokens.surfaceSoft },
                    }}
                  >
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 700,
                          fontSize: '0.79rem',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {report.idea}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.67rem' }}>
                        {report.categoryLabel} · {formatDate(report.createdAt)}
                      </Typography>
                    </Box>
                    <Typography
                      sx={{ fontFamily: displayFont, fontWeight: 800, fontSize: '0.85rem', color: 'primary.main', flex: 'none' }}
                    >
                      {report.overallScore}
                    </Typography>
                    <ArrowForwardRoundedIcon sx={{ fontSize: 14, color: 'text.disabled', flex: 'none' }} />
                  </Box>
                ))}
              </Stack>
            )}
          </Card>
        </Stack>
      </Box>
    </PageContainer>
  );
}
