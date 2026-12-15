import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import {
  Alert,
  Box,
  Card,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Stack,
  Typography,
} from '@mui/material';
import type { AnalysisReport } from '~/shared/types';
import { formatCurrency } from '~/shared/format';
import { SectionHeading } from '~/web/components/ui/SectionHeading';

export function ActionTab({ report }: { report: AnalysisReport }) {
  const { validation, financialNotes, dataGaps } = report;
  const weekColors = ['#249edc', '#249edc', '#666666', '#11567f'];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.25 }}>
      <SectionHeading
        eyebrow="Action plan"
        title="Validate first."
        accent="Sell in 30 days."
        subtitle="Cheap experiments to prove (or disprove) your assumptions before committing to big costs. Adjust the targets to your local conditions."
      />

      <Card sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.4 }}>
          <ScienceOutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
          <Typography variant="h6">Validation experiments</Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.75 }}>
          Run them in order or in parallel. Record the results, then update the COGS calculator and volume assumptions.
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 1.75 }}>
          {validation.experiments.map((experiment, index) => (
            <Box
              key={index}
              sx={{
                p: 2,
                borderRadius: 3,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                gap: 0.9,
              }}
            >
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                <Typography
                  sx={{
                    fontFamily: "'Figtree Variable', Figtree, sans-serif",
                    fontSize: '1.4rem',
                    fontWeight: 800,
                    color: 'secondary.main',
                    lineHeight: 1,
                  }}
                >
                  {String(index + 1).padStart(2, '0')}
                </Typography>
                <Stack direction="row" spacing={0.6} useFlexGap sx={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  <Chip
                    size="small"
                    variant="outlined"
                    label={
                      typeof experiment.cost === 'number'
                        ? formatCurrency(experiment.cost, { compact: true })
                        : String(experiment.cost)
                    }
                  />
                  <Chip size="small" variant="outlined" label={`${experiment.durationDays} days`} />
                </Stack>
              </Stack>
              <Typography variant="h4" sx={{ fontSize: '1.25rem' }}>
                {experiment.title}
              </Typography>
              <Box sx={{ p: 1.25, borderRadius: 2.5, bgcolor: '#f6f9fa', borderLeft: '3px solid #249edc' }}>
                <Typography variant="body2" color="text.primary">
                  <strong>Hypothesis:</strong> {experiment.hypothesis}
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">
                {experiment.method}
              </Typography>
              <Stack
                direction="row"
                spacing={0.75}
                sx={{ alignItems: 'flex-start', mt: 'auto', pt: 1, borderTop: '1px dashed', borderColor: 'divider' }}
              >
                <CheckCircleRoundedIcon sx={{ fontSize: 16, color: 'success.main', mt: 0.25 }} />
                <Typography variant="body2" color="primary.dark">
                  <strong>Success criteria:</strong> {experiment.successCriteria}
                </Typography>
              </Stack>
            </Box>
          ))}
        </Box>
      </Card>

      <Card sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.4 }}>
          <TaskAltRoundedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
          <Typography variant="h6">30-day plan</Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.75 }}>
          Four weeks, one main focus per week, with a clear deliverable.
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
            gap: 1.5,
          }}
        >
          {validation.thirtyDayPlan.map((week, index) => (
            <Box
              key={week.week}
              sx={{
                p: 2,
                borderRadius: 3,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                gap: 1,
              }}
            >
              <Chip
                size="small"
                label={`Week ${week.week}`}
                sx={{
                  bgcolor: weekColors[index % weekColors.length],
                  color: '#ffffff',
                  fontWeight: 800,
                  alignSelf: 'flex-start',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  fontSize: '0.66rem',
                }}
              />
              <Typography variant="h4" sx={{ fontSize: '1.2rem', lineHeight: 1.25 }}>
                {week.focus}
              </Typography>
              <Stack spacing={0.75} sx={{ flex: 1 }}>
                {week.tasks.map((task, taskIndex) => (
                  <Stack key={taskIndex} direction="row" spacing={0.85} sx={{ alignItems: 'flex-start' }}>
                    <Box
                      sx={{
                        width: 13,
                        height: 13,
                        borderRadius: '4px',
                        border: '1.5px solid',
                        borderColor: 'rgba(23,37,30,0.25)',
                        bgcolor: '#ffffff',
                        mt: 0.35,
                        flex: 'none',
                      }}
                    />
                    <Typography variant="body2" color="text.secondary">
                      {task}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
              <Stack
                direction="row"
                spacing={0.75}
                sx={{ alignItems: 'flex-start', pt: 1, borderTop: '1px dashed', borderColor: 'divider' }}
              >
                <FlagOutlinedIcon sx={{ fontSize: 15, color: 'secondary.main', mt: 0.25 }} />
                <Typography variant="caption" color="primary.dark">
                  <strong>Deliverable:</strong> {week.deliverable}
                </Typography>
              </Stack>
            </Box>
          ))}
        </Box>
      </Card>

      <Card sx={{ p: 2.5 }}>
        <Typography variant="h6">Success metrics (KPIs)</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Track these weekly. If one drifts far off target, revisit the calculator before adding fixed costs.
        </Typography>
        <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
          <Table size="small" sx={{ minWidth: 620 }}>
            <TableHead>
              <TableRow>
                <TableCell>Metric</TableCell>
                <TableCell>Target</TableCell>
                <TableCell>Why it matters</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {financialNotes.kpis.map((kpi, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 750 }}>
                      {kpi.name}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={kpi.target}
                      sx={{
                        bgcolor: '#eef7fc',
                        color: 'primary.main',
                        height: 'auto',
                        py: 0.4,
                        '& .MuiChip-label': { whiteSpace: 'normal', lineHeight: 1.35 },
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {kpi.why}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
        <Card sx={{ p: 2.5 }}>
          <Typography variant="h6">Financial assumptions</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
            The basis behind the numbers in this report.
          </Typography>
          <Box component="ul" sx={{ m: 0, pl: 2.25, display: 'flex', flexDirection: 'column', gap: 0.7 }}>
            {financialNotes.assumptions.map((assumption, index) => (
              <li key={index}>
                <Typography variant="body2" color="text.secondary">
                  {assumption}
                </Typography>
              </li>
            ))}
          </Box>
        </Card>
        <Card sx={{ p: 2.5 }}>
          <Typography variant="h6">Financial risks</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
            The most common ways early-stage food businesses leak money.
          </Typography>
          <Box component="ul" sx={{ m: 0, pl: 2.25, display: 'flex', flexDirection: 'column', gap: 0.7 }}>
            {financialNotes.risks.map((risk, index) => (
              <li key={index}>
                <Typography variant="body2" color="text.secondary">
                  {risk}
                </Typography>
              </li>
            ))}
          </Box>
        </Card>
      </Box>

      {dataGaps.length > 0 ? (
        <Alert severity="info">
          <Typography variant="body2" sx={{ fontWeight: 750 }}>
            Data you still need to collect yourself
          </Typography>
          <Box component="ul" sx={{ m: 0, mt: 0.4, pl: 2.25 }}>
            {dataGaps.map((gap, index) => (
              <li key={index}>
                <Typography variant="body2">{gap}</Typography>
              </li>
            ))}
          </Box>
        </Alert>
      ) : null}
    </Box>
  );
}
