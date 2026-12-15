import {
  Box,
} from '@mui/material';
import type { ReactNode } from 'react';
import { Typography } from '~/web/components/common/primitives';

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  subtitle?: ReactNode;
  action?: ReactNode;
}

export function SectionHeading({ eyebrow, title, subtitle, action }: SectionHeadingProps) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', mb: 0.5 }}>
      <Box sx={{ maxWidth: 820 }}>
        {eyebrow ? (
          <Typography variant="overline" color="secondary.dark" sx={{ display: 'block', mb: 0.4 }}>
            {eyebrow}
          </Typography>
        ) : null}
        <Typography variant="h4" sx={{ fontSize: { xs: '1.5rem', md: '1.85rem' } }}>
          {title}
        </Typography>
        {subtitle ? (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.8, maxWidth: '78ch' }}>
            {subtitle}
          </Typography>
        ) : null}
      </Box>
      {action ? <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>{action}</Box> : null}
    </Box>
  );
}
