import type { IdeaBrief, ResearchBundle } from '~/shared/types';
import type { CategoryTemplate } from '~/shared/data/categories';
import type { Db } from '~/server/kernel/database';
import { createCachedTextFetcher } from '../infrastructure/cached-text-fetcher';
import { DrizzleCacheRepository } from '../infrastructure/drizzle-cache.repository';
import { DrizzleMetaRepository } from '../infrastructure/drizzle-meta.repository';
import type { MetaRepository, TextFetcher } from './ports';
import { runResearch, type ResearchOptions } from './research-runner';
import { scrapeArticle, type ScrapeOptions, type ScrapeResult } from './scrape-article';

/** Application facade for the research context: injectable runtime, cached fetcher, scraper. */
export class ResearchService {
  private readonly fetcher: TextFetcher;
  private readonly overpassState: MetaRepository;

  constructor(
    db: Db,
    private readonly defaults: { offline?: boolean } = {},
  ) {
    const cache = new DrizzleCacheRepository(db);
    this.fetcher = createCachedTextFetcher(cache, defaults);
    this.overpassState = new DrizzleMetaRepository(db);
  }

  run(brief: IdeaBrief, category: CategoryTemplate, options: ResearchOptions = {}): Promise<ResearchBundle> {
    return runResearch(
      brief,
      category,
      { fetcher: this.fetcher, overpassState: this.overpassState },
      { ...options, offline: options.offline ?? this.defaults.offline },
    );
  }

  scrape(url: string, options: ScrapeOptions = {}): Promise<ScrapeResult> {
    return scrapeArticle(url, this.fetcher, options);
  }
}
