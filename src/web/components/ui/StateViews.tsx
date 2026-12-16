import { Box, Button, CircularProgress, Stack, Typography, type SxProps, type Theme } from '@mui/material';
import type { ReactNode } from 'react';
import { Art, type ArtName } from '~/web/components/ui/Art';

interface LoadingStateProps {
  label?: string;
  fullScreen?: boolean;
  sx?: SxProps<Theme>;
  children?: ReactNode;
}

/** Minimal loading view: spinner and one line of text. */
export function LoadingState({ label = 'Loading…', fullScreen = false, sx, children }: LoadingStateProps) {
  return (
    <Box
      role="status"
      aria-live="polite"
      sx={{
        ...(fullScreen
          ? { position: 'fixed', inset: 0, zIndex: 1300, bgcolor: 'background.default' }
          : { py: { xs: 8, md: 12 } }),
        display: 'grid',
        placeItems: 'center',
        px: 2,
        ...sx,
      }}
    >
      <Stack spacing={1.75} sx={{ alignItems: 'center' }}>
        <CircularProgress size={28} />
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        {children}
      </Stack>
    </Box>
  );
}

interface EmptyStateProps {
  art?: ArtName;
  title: string;
  text?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
  inline?: boolean;
  sx?: SxProps<Theme>;
  artSx?: SxProps<Theme>;
}

/** Empty state with a friendly illustration and concise copy. */
export function EmptyState({ art = 'empty', title, text, action, compact = false, inline = false, sx, artSx }: EmptyStateProps) {
  if (inline) {
    return (
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: { xs: 1.5, sm: 2 },
          py: 1,
          ...sx,
        }}
      >
        <Art
          name={art}
          sx={{
            height: { xs: 56, sm: 72 },
            width: { xs: 80, sm: 108 },
            flexShrink: 0,
            ...artSx,
          }}
        />
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: 14, fontWeight: 600 }}>{title}</Typography>
          {text ? (
            <Typography color="text.secondary" sx={{ mt: 0.25, fontSize: 13, maxWidth: 520 }}>
              {text}
            </Typography>
          ) : null}
          {action ? <Box sx={{ mt: 1 }}>{action}</Box> : null}
        </Box>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        py: compact ? { xs: 2, md: 3 } : { xs: 4, md: 6 },
        px: 2,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        ...sx,
      }}
    >
      <Art
        name={art}
        sx={{
          height: compact ? { xs: 68, sm: 88 } : { xs: 110, sm: 140, md: 160 },
          width: 'auto',
          maxWidth: '80%',
          mb: compact ? 1.25 : 1.75,
          ...artSx,
        }}
      />
      <Typography sx={{ fontSize: compact ? 14 : 16, fontWeight: 600 }}>{title}</Typography>
      {text ? (
        <Typography color="text.secondary" sx={{ mt: 0.5, fontSize: compact ? 13 : 13.5, maxWidth: 380, lineHeight: 1.6 }}>
          {text}
        </Typography>
      ) : null}
      {action ? <Box sx={{ mt: compact ? 1.5 : 2 }}>{action}</Box> : null}
    </Box>
  );
}

interface ErrorStateProps {
  error?: unknown;
  title?: string;
  text?: ReactNode;
  onRetry?: () => void;
  art?: ArtName;
  compact?: boolean;
  inline?: boolean;
  sx?: SxProps<Theme>;
  artSx?: SxProps<Theme>;
}

/** Friendly error state using an illustration and optional retry. */
export function ErrorState({
  error,
  title = 'Something went wrong',
  text,
  onRetry,
  art = 'error',
  compact = false,
  inline = false,
  sx,
  artSx,
}: ErrorStateProps) {
  const message = text ?? (error instanceof Error ? error.message : typeof error === 'string' ? error : undefined);
  return (
    <Box role="alert" sx={sx}>
      <EmptyState
        art={art}
        title={title}
        text={message}
        compact={compact}
        inline={inline}
        artSx={artSx}
        action={
          onRetry ? (
            <Button variant="outlined" size="small" onClick={onRetry}>
              Try again
            </Button>
          ) : undefined
        }
      />
    </Box>
  );
}
