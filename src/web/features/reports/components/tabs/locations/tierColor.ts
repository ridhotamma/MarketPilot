import type { LocationTier } from '~/shared/types';

export function tierColor(tier: LocationTier): 'success' | 'warning' | 'info' | 'default' {
  if (tier === 'Top pick') return 'success';
  if (tier === 'Strong option') return 'warning';
  if (tier === 'Worth exploring') return 'info';
  return 'default';
}
