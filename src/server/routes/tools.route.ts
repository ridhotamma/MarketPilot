import { Elysia } from 'elysia';
import type { ResolvedAppDeps } from '~/server/app';
import { TestConnectionBodySchema, ScrapeBodySchema } from '~/server/schemas';
import { testConnection } from '~/server/services/ai';
import { sanitizeSettings } from '~/server/services/settings';
import { createTextFetcher, scrapeArticle } from '~/server/services/research';

export function createToolsRoutes(deps: ResolvedAppDeps) {
  return new Elysia({ name: 'tools' })
    .post(
      '/ai/test',
      ({ body }) => testConnection(sanitizeSettings(body.settings), { env: deps.env, fetchImpl: deps.fetchImpl }),
      { body: TestConnectionBodySchema },
    )
    .post(
      '/scrape',
      ({ body }) => {
        const fetcher = createTextFetcher(deps.db, { offline: deps.offline });
        return scrapeArticle(body.url, fetcher, { refresh: Boolean(body.refresh) });
      },
      { body: ScrapeBodySchema },
    );
}
