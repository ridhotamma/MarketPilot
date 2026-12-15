import { Elysia } from 'elysia';
import { SOURCE_CATEGORY_LABELS, SOURCE_REGISTRY } from '~/shared/research/sources';
import type { ResolvedAppDeps } from '~/server/app';
import { buildConfig } from '~/server/services/config.service';

export function createConfigRoutes(deps: ResolvedAppDeps) {
  return new Elysia({ name: 'config' })
    .get('/config', () => buildConfig(deps.env, deps.offline))
    .get('/sources', () => ({ sources: SOURCE_REGISTRY, labels: SOURCE_CATEGORY_LABELS }));
}
