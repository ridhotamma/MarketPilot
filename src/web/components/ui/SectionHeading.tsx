import { Box, Typography } from '@mui/material';
import type { ReactNode } from 'react';

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  accent?: string;
  subtitle?: ReactNode;
  action?: ReactNode;
  align?: 'left' | 'center';
  size?: 'md' | 'lg';
}

/** Compact section title and optional supporting copy. */
export function SectionHeading(props: SectionHeadingProps) {
  const { title, accent, subtitle, action, align = 'left' } = props;
  const centered = align === 'center';
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: { xs: 'flex-start', sm: centered ? 'center' : 'center' },
        justifyContent: 'space-between',
        flexDirection: { xs: 'column', sm: centered ? 'column' : 'row' },
        textAlign: centered ? 'center' : 'left',
        gap: 1.5,
        flexWrap: 'wrap',
        mb: 0.5,
      }}
    >
      <Box sx={{ maxWidth: centered ? 620 : 760, mx: centered ? 'auto' : 0, minWidth: 0 }}>
        <Typography
          component="h2"
          sx={{
            fontWeight: 600,
            fontSize: { xs: '1.08rem', md: '1.18rem' },
            lineHeight: 1.3,
            letterSpacing: '-0.015em',
            color: 'text.primary',
          }}
        >
          {title}
          {accent ? (
            <>
              {' '}
              <Box component="span" sx={{ color: 'primary.main' }}>
                {accent}
              </Box>
            </>
          ) : null}
        </Typography>
        {subtitle ? (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: '72ch' }}>
            {subtitle}
          </Typography>
        ) : null}
      </Box>
      {action ? (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            flexWrap: 'wrap',
            justifyContent: centered ? 'center' : 'flex-start',
          }}
        >
          {action}
        </Box>
      ) : null}
    </Box>
  );
}
