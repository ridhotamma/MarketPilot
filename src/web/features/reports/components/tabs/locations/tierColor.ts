import type { LocationTier } from '~/shared/types';

export function tierColor(tier: LocationTier): 'success' | 'warning' | 'info' | 'default' {
  if (tier === 'Top priority') return 'success';
  if (tier === 'Strong candidate') return 'warning';
  if (tier === 'Worth considering') return 'info';
  return 'default';
}
