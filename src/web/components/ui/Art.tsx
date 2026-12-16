import { Box, type SxProps, type Theme } from '@mui/material';
import emptyArt from '~/web/assets/illustrations/empty.webp';
import errorArt from '~/web/assets/illustrations/error.webp';
import notFoundArt from '~/web/assets/illustrations/notfound.webp';
import researchEmptyArt from '~/web/assets/illustrations/research-empty.webp';

/** Local Pixabay illustrations (credits in assets/illustrations/credits.json). */
const ART = {
  empty: emptyArt,
  'research-empty': researchEmptyArt,
  error: errorArt,
  notfound: notFoundArt,
} as const;

export type ArtName = keyof typeof ART;

interface ArtProps {
  name: ArtName;
  sx?: SxProps<Theme>;
}

export function Art({ name, sx }: ArtProps) {
  return (
    <Box
      component="img"
      src={ART[name]}
      alt=""
      aria-hidden
      loading="lazy"
      draggable={false}
      sx={{
        display: 'block',
        objectFit: 'contain',
        userSelect: 'none',
        pointerEvents: 'none',
        mixBlendMode: 'multiply',
        ...sx,
      }}
    />
  );
}
