import { useEffect, useRef, useState } from 'react';
import { InputAdornment, TextField, Typography, type SxProps, type Theme } from '@mui/material';
import { clamp } from '~/shared/format';

interface NumberInputProps {
  value: number;
  onChange: (value: number) => void;
  prefix?: string;
  suffix?: string;
  min?: number;
  max?: number;
  decimals?: boolean;
  label?: string;
  ariaLabel?: string;
  placeholder?: string;
  fullWidth?: boolean;
  sx?: SxProps<Theme>;
}

function displayValue(value: number, decimals: boolean): string {
  if (!Number.isFinite(value)) return '0';
  if (decimals && !Number.isInteger(value)) return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
  return Math.round(value).toLocaleString('en-US');
}

/** Numeric TextField that allows free typing, updates live, and formats with grouping on blur. */
export function NumberInput({
  value,
  onChange,
  prefix,
  suffix,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  decimals = false,
  label,
  ariaLabel,
  placeholder,
  fullWidth = true,
  sx,
}: NumberInputProps) {
  const [text, setText] = useState(() => displayValue(value, decimals));
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setText(displayValue(value, decimals));
  }, [value, decimals]);

  const commit = (raw: string) => {
    if (decimals) {
      let cleaned = raw.replace(/[^0-9.]/g, '');
      const firstDot = cleaned.indexOf('.');
      if (firstDot !== -1) cleaned = `${cleaned.slice(0, firstDot + 1)}${cleaned.slice(firstDot + 1).replace(/\./g, '')}`;
      setText(cleaned);
      const parsed = cleaned === '' || cleaned === '.' ? 0 : Number(cleaned);
      if (Number.isFinite(parsed)) onChange(clamp(parsed, min, max));
      return;
    }
    const digits = raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    setText(digits);
    const parsed = digits === '' ? 0 : Number(digits);
    if (Number.isFinite(parsed)) onChange(clamp(parsed, min, max));
  };

  return (
    <TextField
      label={label}
      value={text}
      placeholder={placeholder}
      fullWidth={fullWidth}
      sx={sx}
      onFocus={(event) => {
        focused.current = true;
        setText(decimals ? String(value ?? 0) : String(Math.round(value ?? 0)));
        const input = event.target as HTMLInputElement;
        requestAnimationFrame(() => input.select());
      }}
      onBlur={() => {
        focused.current = false;
        setText(displayValue(value, decimals));
      }}
      onChange={(event) => commit(event.target.value)}
      slotProps={{
        htmlInput: { inputMode: decimals ? 'decimal' : 'numeric', 'aria-label': ariaLabel ?? label ?? 'number' },
        input: {
          ...(prefix
            ? {
                startAdornment: (
                  <InputAdornment position="start">
                    <Typography
                      component="span"
                      sx={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.04em', color: 'text.secondary' }}
                    >
                      {prefix}
                    </Typography>
                  </InputAdornment>
                ),
              }
            : {}),
          ...(suffix
            ? {
                endAdornment: (
                  <InputAdornment position="end">
                    <Typography
                      component="span"
                      sx={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.04em', color: 'text.secondary' }}
                    >
                      {suffix}
                    </Typography>
                  </InputAdornment>
                ),
              }
            : {}),
        },
      }}
    />
  );
}
