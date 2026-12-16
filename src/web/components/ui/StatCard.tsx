import { Box, Card, Typography } from '@mui/material';
import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  accent?: boolean;
  icon?: ReactNode;
  valueColor?: string;
  sx?: Record<string, unknown>;
}

/** Compact flat metric card. */
export function StatCard({ label, value, sub, accent = false, icon, valueColor, sx }: StatCardProps) {
  return (
    <Card sx={{ position: 'relative', p: 2, height: '100%', ...sx }}>
      {icon ? (
        <Box
          sx={{
            position: 'absolute',
            top: 14,
            right: 14,
            color: 'text.disabled',
            display: 'flex',
            '& svg': { fontSize: 17 },
          }}
        >
          {icon}
        </Box>
      ) : null}
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', pr: icon ? 3 : 0 }}>
        {label}
      </Typography>
      <Box
        component="div"
        sx={{
          mt: 0.5,
          fontWeight: 600,
          fontSize: { xs: '1.15rem', md: '1.25rem' },
          lineHeight: 1.25,
          letterSpacing: '-0.015em',
          color: valueColor ?? (accent ? 'primary.main' : 'text.primary'),
          overflowWrap: 'anywhere',
        }}
      >
        {value}
      </Box>
      {sub ? (
        <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.5, lineHeight: 1.5 }}>
          {sub}
        </Typography>
      ) : null}
    </Card>
  );
}
