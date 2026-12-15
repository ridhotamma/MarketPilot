import { Stack as MuiStack, Typography as MuiTypography, type StackProps, type TypographyProps } from '@mui/material';
import type { ElementType, ReactElement } from 'react';

/**
 * Thin wrappers around MUI Stack and Typography that keep a few ergonomic
 * style props (alignItems, fontWeight, …) working by folding them into `sx`.
 * MUI v9 removed system props from components, so this keeps call sites concise.
 */

type StackExtraProps = {
  alignItems?: unknown;
  justifyContent?: unknown;
  flexWrap?: unknown;
  gap?: unknown;
  component?: ElementType;
};

export function Stack({ alignItems, justifyContent, flexWrap, gap, sx, component, ...rest }: StackProps & StackExtraProps) {
  const extra = {
    ...(alignItems !== undefined ? { alignItems } : {}),
    ...(justifyContent !== undefined ? { justifyContent } : {}),
    ...(flexWrap !== undefined ? { flexWrap } : {}),
    ...(gap !== undefined ? { gap } : {}),
  };
  const Comp = MuiStack as unknown as (props: Record<string, unknown>) => ReactElement;
  return <Comp component={component} {...(rest as object)} sx={[extra, ...(Array.isArray(sx) ? sx : [sx])]} />;
}

type TypographyExtraProps = {
  fontWeight?: unknown;
  textTransform?: unknown;
  letterSpacing?: unknown;
  lineHeight?: unknown;
  component?: ElementType;
};

export function Typography({
  fontWeight,
  textTransform,
  letterSpacing,
  lineHeight,
  sx,
  component,
  ...rest
}: TypographyProps & TypographyExtraProps) {
  const extra = {
    ...(fontWeight !== undefined ? { fontWeight } : {}),
    ...(textTransform !== undefined ? { textTransform } : {}),
    ...(letterSpacing !== undefined ? { letterSpacing } : {}),
    ...(lineHeight !== undefined ? { lineHeight } : {}),
  };
  const Comp = MuiTypography as unknown as (props: Record<string, unknown>) => ReactElement;
  return <Comp component={component} {...(rest as object)} sx={[extra, ...(Array.isArray(sx) ? sx : [sx])]} />;
}
