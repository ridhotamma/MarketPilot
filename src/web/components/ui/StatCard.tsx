import { Box, Card, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { displayFont } from '~/web/app/theme';

interface StatCardProps {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  accent?: boolean;
  icon?: ReactNode;
  valueColor?: string;
  sx?: Record<string, unknown>;
}

/** Compact dashboard metric card. */
export function StatCard({ label, value, sub, accent = false, icon, valueColor, sx }: StatCardProps) {
  return (
    <Card
      sx={{
        position: 'relative',
        p: 2.25,
        height: '100%',
        borderRadius: 2.5,
        borderColor: accent ? 'rgba(36,158,220,0.45)' : 'divider',
        bgcolor: 'background.paper',
        ...sx,
      }}
    >
      {icon ? (
        <Box sx={{ position: 'absolute', top: 16, right: 16, color: 'primary.main', display: 'flex', '& svg': { fontSize: 18 } }}>
          {icon}
        </Box>
      ) : null}
      <Typography
        variant="overline"
        color="text.secondary"
        sx={{ display: 'block', pr: icon ? 3.5 : 0, mb: 0.75, fontSize: '0.62rem' }}
      >
        {label}
      </Typography>
      <Box
        component="div"
        sx={{
          fontFamily: displayFont,
          fontWeight: 800,
          fontSize: { xs: '1.25rem', md: '1.4rem' },
          lineHeight: 1.1,
          letterSpacing: '-0.015em',
          color: valueColor ?? (accent ? 'primary.main' : 'text.primary'),
          overflowWrap: 'anywhere',
        }}
      >
        {value}
      </Box>
      {sub ? (
        <Typography
          variant="caption"
          color="text.secondary"
          component="div"
          sx={{ mt: 0.75, fontSize: '0.72rem', lineHeight: 1.45 }}
        >
          {sub}
        </Typography>
      ) : null}
    </Card>
  );
}
