import { Box, Divider, Link, Stack, Typography } from '@mui/material';
import type { ResearchSignal, SignalType } from '~/shared/types';
import { formatDate, formatRelativeDate, truncate } from '~/shared/format';

const TYPE_LABEL: Record<SignalType, string> = {
  news: 'News',
  trend: 'Trend',
  manual: 'Manual',
  community: 'Community',
  review: 'Review',
  poi: 'Place',
  official: 'Official',
};

/** Quiet, readable list of research signals. */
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
    <Stack divider={<Divider flexItem />} spacing={0}>
      {list.map((signal) => (
        <Box key={signal.id} sx={{ py: 1.4 }}>
          <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 0.35 }}>
            <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
              {TYPE_LABEL[signal.type] ?? signal.type}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              ·
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.primary', fontWeight: 500 }}>
              {signal.sourceName}
            </Typography>
            {signal.publishedAt ? (
              <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
                {formatDate(signal.publishedAt)} · {formatRelativeDate(signal.publishedAt)}
              </Typography>
            ) : null}
          </Stack>
          <Typography variant="body2" sx={{ fontWeight: 500, lineHeight: 1.5, wordBreak: 'break-word' }}>
            {signal.url ? (
              <Link href={signal.url} target="_blank" rel="noopener noreferrer" color="inherit">
                {signal.title}
              </Link>
            ) : (
              signal.title
            )}
          </Typography>
          {!compact && signal.snippet ? (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.35 }}>
              {truncate(signal.snippet, 240)}
            </Typography>
          ) : null}
        </Box>
      ))}
    </Stack>
  );
}
