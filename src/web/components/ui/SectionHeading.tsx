import { Box, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { displayFont } from '~/web/app/theme';

interface SectionHeadingProps {
  eyebrow?: string;
  /** First line of the headline, rendered in ink. */
  title: string;
  /** Optional second line, rendered in primary blue (Snowflake-style two-tone headline). */
  accent?: string;
  subtitle?: ReactNode;
  action?: ReactNode;
  align?: 'left' | 'center';
  size?: 'md' | 'lg';
}

export function SectionHeading({ eyebrow, title, accent, subtitle, action, align = 'left', size = 'md' }: SectionHeadingProps) {
  const centered = align === 'center';
  const titleSize = size === 'lg' ? { xs: '2.1rem', sm: '2.9rem', md: '3.5rem' } : { xs: '1.7rem', sm: '2.1rem', md: '2.35rem' };
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: centered ? 'center' : 'flex-end',
        justifyContent: 'space-between',
        flexDirection: centered ? 'column' : { xs: 'column', md: 'row' },
        textAlign: centered ? 'center' : 'left',
        gap: 2,
        flexWrap: 'wrap',
        mb: 0.5,
      }}
    >
      <Box sx={{ maxWidth: centered ? 760 : 820, mx: centered ? 'auto' : 0 }}>
        {eyebrow ? (
          <Typography variant="overline" color="text.secondary" sx={{ display: 'block', mb: 1.25 }}>
            {eyebrow}
          </Typography>
        ) : null}
        <Typography
          component="h2"
          sx={{
            fontFamily: displayFont,
            fontWeight: 900,
            fontSize: titleSize,
            lineHeight: 0.94,
            letterSpacing: '-0.02em',
            textTransform: 'uppercase',
            color: 'text.primary',
          }}
        >
          {title}
          {accent ? (
            <>
              <br />
              <Box component="span" sx={{ color: 'primary.main' }}>
                {accent}
              </Box>
            </>
          ) : null}
        </Typography>
        {subtitle ? (
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ mt: 1.5, maxWidth: '70ch', fontSize: { xs: '0.95rem', md: '1rem' } }}
          >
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
