import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import { Box, Chip, LinearProgress, Link, Stack, Typography } from '@mui/material';
import type { ResearchSignal, SignalType } from '~/shared/types';
import { formatDate, formatRelativeDate, truncate } from '~/shared/format';
import { displayFont } from '~/web/app/theme';

const SIGNAL_META: Record<
  SignalType,
  { label: string; color: 'primary' | 'secondary' | 'default' | 'info'; icon: React.ReactNode }
> = {
  news: { label: 'News', color: 'primary', icon: <ArticleOutlinedIcon sx={{ fontSize: 14 }} /> },
  trend: { label: 'Trend', color: 'info', icon: <TrendingUpRoundedIcon sx={{ fontSize: 14 }} /> },
  manual: { label: 'Manual', color: 'secondary', icon: <EditNoteOutlinedIcon sx={{ fontSize: 14 }} /> },
  community: { label: 'Community', color: 'default', icon: <ForumOutlinedIcon sx={{ fontSize: 14 }} /> },
  review: { label: 'Review', color: 'default', icon: <ForumOutlinedIcon sx={{ fontSize: 14 }} /> },
  poi: { label: 'POI', color: 'default', icon: <ArticleOutlinedIcon sx={{ fontSize: 14 }} /> },
  official: { label: 'Official', color: 'primary', icon: <ArticleOutlinedIcon sx={{ fontSize: 14 }} /> },
};

export function SignalList({
  signals,
  limit,
  compact = false,
}: {
  signals: ResearchSignal[];
  limit?: number;
  compact?: boolean;
}) {
  const list = typeof limit === 'number' ? signals.slice(0, limit) : signals;
  if (list.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No signals collected yet.
      </Typography>
    );
  }
  return (
    <Stack spacing={1.25}>
      {list.map((signal) => {
        const meta = SIGNAL_META[signal.type] ?? SIGNAL_META.news;
        return (
          <Box
            key={signal.id}
            sx={{
              p: compact ? 1.75 : 2,
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              bgcolor: 'background.default',
              transition: 'border-color 140ms ease, box-shadow 140ms ease',
              '&:hover': {
                borderColor: 'rgba(36,158,220,0.45)',
                boxShadow: 'rgba(152,162,179,0.22) 0 2px 6px, rgba(152,162,179,0.1) 0 10px 20px',
              },
            }}
          >
            <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 0.75 }}>
              <Chip size="small" color={meta.color} variant="outlined" icon={meta.icon as any} label={meta.label} />
              <Typography variant="caption" sx={{ fontFamily: displayFont, fontWeight: 800, color: 'text.primary' }}>
                {signal.sourceName}
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  fontFamily: 'monospace',
                  px: 0.75,
                  borderRadius: 0.5,
                  bgcolor: 'primary.light',
                  color: 'primary.dark',
                  fontSize: '0.68rem',
                }}
              >
                {signal.id}
              </Typography>
              {signal.publishedAt ? (
                <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
                  {formatDate(signal.publishedAt)} · {formatRelativeDate(signal.publishedAt)}
                </Typography>
              ) : null}
            </Stack>
            <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.45, wordBreak: 'break-word' }}>
              {signal.url ? (
                <Link
                  href={signal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  color="inherit"
                  sx={{ '&:hover': { color: 'primary.main' } }}
                >
                  {signal.title}
                </Link>
              ) : (
                signal.title
              )}
            </Typography>
            {!compact && signal.snippet ? (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {truncate(signal.snippet, 260)}
              </Typography>
            ) : null}
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 1.25 }}>
              <Typography variant="caption" color="text.secondary" sx={{ minWidth: 62 }}>
                Relevance
              </Typography>
              <LinearProgress variant="determinate" value={Math.round(signal.relevance * 100)} sx={{ flex: 1, height: 5 }} />
              <Typography variant="caption" sx={{ fontWeight: 700, minWidth: 34, textAlign: 'right' }}>
                {Math.round(signal.relevance * 100)}%
              </Typography>
            </Stack>
          </Box>
        );
      })}
    </Stack>
  );
}
