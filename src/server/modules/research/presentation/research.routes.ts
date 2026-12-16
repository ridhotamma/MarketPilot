import { Elysia } from 'elysia';
import type { ResearchService } from '~/server/modules/research/application/research.service';
import { ScrapeBodySchema } from '~/server/modules/research/presentation/research.schema';

/** Research HTTP boundary: polite article scraping for manual signals. */
export function createResearchRoutes(research: ResearchService) {
  return new Elysia({ name: 'research' }).post(
    '/scrape',
    ({ body }) => research.scrape(body.url, { refresh: Boolean(body.refresh) }),
    { body: ScrapeBodySchema },
  );
}
