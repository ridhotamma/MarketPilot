import { Box } from '@mui/material';

interface ScoreRingProps {
  /** 'light' draws a blue ring on white; 'dark' draws a white ring on a blue panel. */
  variant?: 'dark' | 'light';
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
}

export function ScoreRing({ value, size = 148, stroke = 11, variant = 'light', label = 'score' }: ScoreRingProps) {
  const safe = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - safe / 100);
  const onBlue = variant === 'dark';
  const track = onBlue ? 'rgba(255,255,255,0.28)' : '#e5eff5';
  const strokeColor = onBlue ? '#ffffff' : '#249edc';

  return (
    <Box sx={{ position: 'relative', width: size, height: size, flex: 'none', display: 'grid', placeItems: 'center' }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`Score ${Math.round(safe)} out of 100`}
      >
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          lineHeight: 1,
        }}
      >
        <Box
          component="span"
          sx={{
            fontFamily: "'Figtree Variable', Figtree, sans-serif",
            fontWeight: 900,
            fontSize: size * 0.31,
            lineHeight: 0.9,
            letterSpacing: '-0.03em',
            color: onBlue ? '#ffffff' : '#000000',
          }}
        >
          {Math.round(safe)}
        </Box>
        <Box
          component="span"
          sx={{
            fontFamily: "'Figtree Variable', Figtree, sans-serif",
            fontSize: 10,
            fontWeight: 800,
            color: onBlue ? 'rgba(255,255,255,0.8)' : '#666666',
            mt: 0.5,
          }}
        >
          / 100
        </Box>
        {label ? (
          <Box
            component="span"
            sx={{
              fontFamily: "'Figtree Variable', Figtree, sans-serif",
              fontSize: 8.5,
              fontWeight: 800,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: onBlue ? '#ffffff' : '#11567f',
              mt: 0.6,
              px: 1,
              textAlign: 'center',
            }}
          >
            {label}
          </Box>
        ) : null}
      </Box>
    </Box>
  );
}
