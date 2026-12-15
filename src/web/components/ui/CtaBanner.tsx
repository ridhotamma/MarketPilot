import { Box, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { displayFont } from '~/web/app/theme';
import { PageContainer } from './PageContainer';

interface CtaBannerProps {
  eyebrow: string;
  title: string;
  accent: string;
  description: string;
  actions?: ReactNode;
}

/** Blue closing banner designed to straddle the page and the navy footer. */
export function CtaBanner({ eyebrow, title, accent, description, actions }: CtaBannerProps) {
  return (
    <PageContainer sx={{ position: 'relative', zIndex: 2, mt: { xs: 7, md: 10 }, mb: { xs: '-56px', md: '-72px' } }}>
      <Box
        sx={{
          backgroundColor: 'primary.main',
          borderRadius: { xs: 3, md: 4 },
          px: { xs: 3, md: 6 },
          py: { xs: 4, md: 5.5 },
          color: '#fff',
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'flex-start', md: 'center' },
          justifyContent: 'space-between',
          gap: 3,
          boxShadow: 'rgba(17,86,127,0.22) 0 16px 40px',
        }}
      >
        <Box sx={{ maxWidth: 700 }}>
          <Typography variant="overline" sx={{ color: '#fff', opacity: 0.9, display: 'block', mb: 1 }}>
            {eyebrow}
          </Typography>
          <Typography
            component="h2"
            sx={{
              fontFamily: displayFont,
              fontWeight: 900,
              fontSize: { xs: '1.8rem', sm: '2.4rem', md: '2.85rem' },
              lineHeight: 0.92,
              letterSpacing: '-0.02em',
              textTransform: 'uppercase',
              color: '#000',
            }}
          >
            {title}
            <br />
            <Box component="span" sx={{ color: '#fff' }}>
              {accent}
            </Box>
          </Typography>
          <Typography variant="body1" sx={{ mt: 1.5, color: 'rgba(255,255,255,0.92)', maxWidth: 560, fontSize: '0.95rem' }}>
            {description}
          </Typography>
        </Box>
        {actions ? <Box sx={{ display: 'flex', gap: 1.25, flexWrap: 'wrap', flexShrink: 0 }}>{actions}</Box> : null}
      </Box>
    </PageContainer>
  );
}
