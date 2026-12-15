import Container from '@mui/material/Container';
import type { ReactNode } from 'react';

/** The 1,253px editorial content column used across marketing and report pages. */
export function PageContainer({ children, sx }: { children: ReactNode; sx?: Record<string, unknown> }) {
  return (
    <Container maxWidth={false} sx={{ width: '100%', maxWidth: 1253, mx: 'auto', px: { xs: 2.5, sm: 4, md: 6 }, ...sx }}>
      {children}
    </Container>
  );
}
