import { Box, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { displayFont } from '~/web/app/theme';

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  accent?: string;
  subtitle?: ReactNode;
  action?: ReactNode;
  align?: 'left' | 'center';
  size?: 'md' | 'lg';
}

/** Compact dashboard section heading with an optional blue secondary phrase. */
export function SectionHeading({ eyebrow, title, accent, subtitle, action, align = 'left' }: SectionHeadingProps) {
  const centered = align === 'center';
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: { xs: 'flex-start', sm: centered ? 'center' : 'flex-end' },
        justifyContent: 'space-between',
        flexDirection: { xs: 'column', sm: centered ? 'column' : 'row' },
        textAlign: centered ? 'center' : 'left',
        gap: 1.5,
        flexWrap: 'wrap',
        mb: 0.25,
      }}
    >
      <Box sx={{ maxWidth: centered ? 620 : 780, mx: centered ? 'auto' : 0, minWidth: 0 }}>
        {eyebrow ? (
          <Typography variant="overline" color="text.secondary" sx={{ display: 'block', mb: 0.5, fontSize: '0.65rem' }}>
            {eyebrow}
          </Typography>
        ) : null}
        <Typography
          component="h2"
          sx={{
            fontFamily: displayFont,
            fontWeight: 800,
            fontSize: { xs: '1.2rem', md: '1.35rem' },
            lineHeight: 1.25,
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
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: '72ch', fontSize: '0.82rem' }}>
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
