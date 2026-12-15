import {
  Box,
} from '@mui/material';
import { Typography } from '~/web/components/common/primitives';

interface ScoreRingProps {
  value: number;
  size?: number;
  stroke?: number;
  variant?: 'dark' | 'light';
  label?: string;
}

export function ScoreRing({ value, size = 148, stroke = 11, variant = 'dark', label = 'score' }: ScoreRingProps) {
  const safe = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - safe / 100);
  const gradientId = `score-ring-${variant}`;
  const isDark = variant === 'dark';
  return (
    <Box sx={{ position: 'relative', width: size, height: size, flex: 'none', display: 'grid', placeItems: 'center' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Score ${Math.round(safe)} out of 100`}>
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isDark ? '#F5C35B' : '#1F6B4E'} />
            <stop offset="100%" stopColor={isDark ? '#F08A4B' : '#E25C27'} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={isDark ? 'rgba(255,255,255,0.16)' : '#E7DECA'} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 600ms ease' }}
        />
      </svg>
      <Box sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}>
        <Typography sx={{ fontFamily: "'Fraunces Variable', Georgia, serif", fontWeight: 600, fontSize: size * 0.3, color: isDark ? '#FFFDF7' : '#17251E', letterSpacing: '-0.03em' }}>
          {Math.round(safe)}
        </Typography>
        <Typography sx={{ fontSize: 10, fontWeight: 650, color: isDark ? 'rgba(248,243,230,0.62)' : '#68746C', mt: 0.3 }}>/ 100</Typography>
        {label ? (
          <Typography sx={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: isDark ? '#F5C35B' : '#C94D1C', mt: 0.6, textAlign: 'center', px: 1 }}>
            {label}
          </Typography>
        ) : null}
      </Box>
    </Box>
  );
}
