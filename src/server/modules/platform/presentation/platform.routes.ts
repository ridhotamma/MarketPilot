import { Elysia } from 'elysia';
import { REPORT_VERSION } from '~/server/modules/analysis';
import { SOURCE_CATEGORY_LABELS, SOURCE_REGISTRY } from '~/server/modules/research';
import type { AppContext } from '~/server/context';
import { buildPlatformConfig } from '~/server/modules/platform/application/build-platform-config';

/** Platform HTTP boundary: health, public config, source catalog. */
export function createPlatformRoutes(context: Pick<AppContext, 'env' | 'offline'>) {
  return new Elysia({ name: 'platform' })
    .get('/health', () => ({
      ok: true,
      name: 'MarketPilot',
      version: REPORT_VERSION,
      time: new Date().toISOString(),
    }))
    .get('/config', () => buildPlatformConfig(context.env, context.offline))
    .get('/sources', () => ({ sources: SOURCE_REGISTRY, labels: SOURCE_CATEGORY_LABELS }));
}
