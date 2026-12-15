import {
  Box,
  Paper,
  type SxProps,
  type Theme,
} from '@mui/material';
import type { ReactNode } from 'react';
import { Typography } from '~/web/components/common/primitives';

interface StatCardProps {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  accent?: boolean;
  icon?: ReactNode;
  valueColor?: string;
  sx?: SxProps<Theme>;
}

export function StatCard({ label, value, sub, accent = false, icon, valueColor, sx }: StatCardProps) {
  return (
    <Paper
      sx={{
        position: 'relative',
        p: 2,
        height: '100%',
        border: '1px solid',
        borderColor: accent ? 'rgba(226,92,39,0.3)' : 'divider',
        bgcolor: accent ? 'rgba(253,244,232,0.9)' : 'rgba(255,252,246,0.88)',
        boxShadow: '0 1px 2px rgba(23,37,30,0.04), 0 10px 24px -20px rgba(23,37,30,0.35)',
        borderRadius: 4,
        ...sx,
      }}
    >
      <Typography variant="caption" fontWeight={750} color="text.secondary" sx={{ display: 'block', pr: icon ? 4.5 : 0, lineHeight: 1.4 }}>
        {label}
      </Typography>
      <Typography
        sx={{
          fontFamily: "'Fraunces Variable', Georgia, serif",
          fontWeight: 600,
          fontSize: '1.6rem',
          lineHeight: 1.15,
          letterSpacing: '-0.02em',
          mt: 0.4,
          color: valueColor ?? 'text.primary',
          wordBreak: 'break-word',
        }}
      >
        {value}
      </Typography>
      {sub ? (
        <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.5, lineHeight: 1.45 }}>
          {sub}
        </Typography>
      ) : null}
      {icon ? <Box sx={{ position: 'absolute', top: 14, right: 14, color: 'primary.main', opacity: 0.85 }}>{icon}</Box> : null}
    </Paper>
  );
}
