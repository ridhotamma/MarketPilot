import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import {
  Box,
  Chip,
  LinearProgress,
  Link,
} from '@mui/material';
import type { ResearchSignal, SignalType } from '~/shared/types';
import { formatDate, formatRelativeDate, truncate } from '~/shared/format';
import { Stack, Typography } from '~/web/components/common/primitives';

const SIGNAL_META: Record<SignalType, { label: string; color: 'primary' | 'secondary' | 'warning' | 'info' | 'default'; icon: React.ReactNode }> = {
  news: { label: 'News', color: 'primary', icon: <ArticleOutlinedIcon sx={{ fontSize: 14 }} /> },
  trend: { label: 'Trend', color: 'warning', icon: <TrendingUpRoundedIcon sx={{ fontSize: 14 }} /> },
  manual: { label: 'Manual', color: 'secondary', icon: <EditNoteOutlinedIcon sx={{ fontSize: 14 }} /> },
  community: { label: 'Community', color: 'info', icon: <ForumOutlinedIcon sx={{ fontSize: 14 }} /> },
  review: { label: 'Review', color: 'info', icon: <ForumOutlinedIcon sx={{ fontSize: 14 }} /> },
  poi: { label: 'POI', color: 'default', icon: <ArticleOutlinedIcon sx={{ fontSize: 14 }} /> },
  official: { label: 'Official', color: 'default', icon: <ArticleOutlinedIcon sx={{ fontSize: 14 }} /> },
};

export function SignalList({ signals, limit, compact = false }: { signals: ResearchSignal[]; limit?: number; compact?: boolean }) {
  const list = typeof limit === 'number' ? signals.slice(0, limit) : signals;
  if (list.length === 0) {
    return <Typography variant="body2" color="text.secondary">No signals collected yet.</Typography>;
  }
  return (
    <Stack spacing={1.25}>
      {list.map((signal) => {
        const meta = SIGNAL_META[signal.type] ?? SIGNAL_META.news;
        return (
          <Box
            key={signal.id}
            sx={{
              p: compact ? 1.5 : 1.75,
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 3,
              bgcolor: 'rgba(255,253,248,0.75)',
              transition: 'border-color 150ms ease, box-shadow 150ms ease',
              '&:hover': { borderColor: 'rgba(21,80,59,0.35)', boxShadow: '0 8px 22px -16px rgba(12,43,33,0.4)' },
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 0.6 }}>
              <Chip size="small" color={meta.color} variant="outlined" icon={meta.icon as any} label={meta.label} sx={{ height: 22, fontSize: '0.68rem' }} />
              <Typography variant="caption" fontWeight={700} color="text.primary">{signal.sourceName}</Typography>
              <Typography variant="caption" sx={{ fontFamily: 'monospace', px: 0.7, borderRadius: 1, bgcolor: '#F4EDDD', color: 'text.secondary' }}>{signal.id}</Typography>
              {signal.publishedAt ? (
                <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
                  {formatDate(signal.publishedAt)} · {formatRelativeDate(signal.publishedAt)}
                </Typography>
              ) : null}
            </Stack>
            <Typography variant="body2" fontWeight={700} sx={{ lineHeight: 1.45, wordBreak: 'break-word' }}>
              {signal.url ? (
                <Link href={signal.url} target="_blank" rel="noopener noreferrer" underline="hover" color="inherit">
                  {signal.title}
                </Link>
              ) : (
                signal.title
              )}
            </Typography>
            {!compact && signal.snippet ? (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{truncate(signal.snippet, 260)}</Typography>
            ) : null}
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1 }}>
              <Typography variant="caption" color="text.secondary" sx={{ minWidth: 64 }}>Relevance</Typography>
              <LinearProgress
                variant="determinate"
                value={Math.round(signal.relevance * 100)}
                sx={{ flex: 1, height: 6, borderRadius: 99, bgcolor: 'rgba(23,37,30,0.08)', '& .MuiLinearProgress-bar': { borderRadius: 99, bgcolor: signal.relevance >= 0.85 ? 'primary.main' : 'warning.main' } }}
              />
              <Typography variant="caption" fontWeight={700} sx={{ minWidth: 34, textAlign: 'right' }}>{Math.round(signal.relevance * 100)}%</Typography>
            </Stack>
          </Box>
        );
      })}
    </Stack>
  );
}
