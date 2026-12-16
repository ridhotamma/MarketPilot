import { Box, List, ListItem, Typography, type SxProps, type Theme } from '@mui/material';
import type { ReactNode } from 'react';

/** Bulleted text list built with MUI List primitives. */
export function BulletList({ items, sx }: { items: ReactNode[]; sx?: SxProps<Theme> }) {
  return (
    <List
      disablePadding
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 0.6,
        ...sx,
      }}
    >
      {items.map((item, index) => (
        <ListItem key={index} disableGutters sx={{ alignItems: 'flex-start', py: 0, px: 0 }}>
          <Box
            component="span"
            aria-hidden
            sx={{ width: 4, height: 4, borderRadius: '50%', bgcolor: 'text.disabled', mt: '0.48rem', mr: 1, flexShrink: 0 }}
          />
          <Typography component="div" variant="body2" color="text.secondary" sx={{ minWidth: 0 }}>
            {item}
          </Typography>
        </ListItem>
      ))}
    </List>
  );
}
