import { Box } from '@mui/material';
import type { ReactNode } from 'react';

/** Inline emphasized text using MUI Box. */
export function Strong({ children }: { children: ReactNode }) {
  return (
    <Box component="span" sx={{ fontWeight: 600, color: 'inherit' }}>
      {children}
    </Box>
  );
}
