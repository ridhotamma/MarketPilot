import { Box, Typography } from '@mui/material';
import type { PriceBand } from '~/shared/types';
import { clamp, formatCurrency } from '~/shared/format';

export function PriceBandBar({ band, price, recommended }: { band?: PriceBand; price: number; recommended: number }) {
  if (!band) return null;
  const low = Math.max(0, Math.min(band.budget[0], price, recommended) * 0.85);
  const high = Math.max(band.premium[1], price, recommended) * 1.08;
  const span = Math.max(1, high - low);
  const pos = (value: number) => clamp(((value - low) / span) * 100, 0, 100);
  const segment = (range: [number, number], bg: string, label: string) => {
    const left = pos(range[0]);
    const width = Math.max(2, pos(range[1]) - left);
    return (
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          height: 36,
          left: `${left}%`,
          width: `${width}%`,
          bgcolor: bg,
          borderRadius: 2.5,
          color: '#fff',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          px: 0.5,
        }}
      >
        <Typography
          sx={{ fontSize: '0.62rem', fontWeight: 800, letterSpacing: '0.04em', textTransform: 'uppercase', lineHeight: 1.1 }}
        >
          {label}
        </Typography>
        <Typography sx={{ fontSize: '0.56rem', opacity: 0.86, lineHeight: 1.15 }}>
          {formatCurrency(range[0], { compact: true })}–{formatCurrency(range[1], { compact: true })}
        </Typography>
      </Box>
    );
  };
  return (
    <Box sx={{ position: 'relative', pt: 4, pb: 0.5, my: 0.5 }}>
      <Box sx={{ position: 'relative', height: 36, borderRadius: 2.5, bgcolor: '#ecf1f5' }}>
        {segment(band.budget, '#68bdf0', 'Budget')}
        {segment(band.standard, '#249edc', 'Standard')}
        {segment(band.premium, 'linear-gradient(90deg, #249edc, #11567f)', 'Premium')}
        <Box
          sx={{
            position: 'absolute',
            top: -32,
            left: `${pos(price)}%`,
            transform: 'translateX(-50%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            pointerEvents: 'none',
            zIndex: 2,
          }}
        >
          <Box
            sx={{
              px: 0.9,
              py: 0.3,
              borderRadius: 1.5,
              bgcolor: 'secondary.main',
              color: '#fff',
              fontSize: '0.64rem',
              fontWeight: 800,
              whiteSpace: 'nowrap',
              boxShadow: '0 6px 12px -6px rgba(17,86,127,0.25)',
            }}
          >
            {formatCurrency(price, { compact: true })}
          </Box>
          <Box
            sx={{
              width: 0,
              height: 0,
              borderLeft: '5px solid transparent',
              borderRight: '5px solid transparent',
              borderTop: '6px solid #249edc',
            }}
          />
        </Box>
      </Box>
    </Box>
  );
}
