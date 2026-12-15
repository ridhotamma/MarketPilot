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

/** Minimal metric card: uppercase grey label, heavy Figtree value, optional blue icon. */
export function StatCard({ label, value, sub, accent = false, icon, valueColor, sx }: StatCardProps) {
  return (
    <Card
      sx={{
        position: 'relative',
        p: 3,
        height: '100%',
        borderRadius: 3,
        borderColor: accent ? 'rgba(36,158,220,0.45)' : 'divider',
        bgcolor: accent ? 'background.default' : 'background.default',
        boxShadow: accent
          ? 'rgba(36,158,220,0.18) 0 2px 8px, rgba(36,158,220,0.08) 0 12px 24px'
          : 'rgba(152,162,179,0.18) 0 2px 6px, rgba(152,162,179,0.08) 0 10px 20px',
        ...sx,
      }}
    >
      {icon ? (
        <Box sx={{ position: 'absolute', top: 22, right: 22, color: 'primary.main', display: 'flex', '& svg': { fontSize: 22 } }}>
          {icon}
        </Box>
      ) : null}
      <Typography variant="overline" color="text.secondary" sx={{ display: 'block', pr: icon ? 4 : 0, mb: 1 }}>
        {label}
      </Typography>
      <Box
        component="div"
        sx={{
          fontFamily: displayFont,
          fontWeight: 900,
          fontSize: { xs: '1.65rem', md: '1.95rem' },
          lineHeight: 0.98,
          letterSpacing: '-0.02em',
          color: valueColor ?? (accent ? 'primary.main' : 'text.primary'),
          overflowWrap: 'anywhere',
        }}
      >
        {value}
      </Box>
      {sub ? (
        <Typography variant="body2" color="text.secondary" component="div" sx={{ mt: 1, fontSize: '0.82rem' }}>
          {sub}
        </Typography>
      ) : null}
    </Card>
  );
}
