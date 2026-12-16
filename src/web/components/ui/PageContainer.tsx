import Container from '@mui/material/Container';
import type { ReactNode } from 'react';

/** Page content column with consistent horizontal padding. */
export function PageContainer({ children, sx }: { children: ReactNode; sx?: Record<string, unknown> }) {
  return (
    <Container maxWidth={false} sx={{ width: '100%', maxWidth: 1240, mx: 'auto', px: { xs: 2, sm: 3, lg: 4 }, ...sx }}>
      {children}
    </Container>
  );
}
