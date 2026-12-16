import { resolveAppContext, type AppContext, type AppDeps } from '~/server/context';
import { AnalysisService } from '~/server/modules/analysis';
import { ReportService, DrizzleReportRepository } from '~/server/modules/reports';
import { ResearchService } from '~/server/modules/research';

export interface AppContainer extends AppContext {
  reports: ReportService;
  research: ResearchService;
  analysis: AnalysisService;
}

/** Composition root: build repositories, application services, and use cases once. */
export function createContainer(deps: AppDeps): AppContainer {
  const context = resolveAppContext(deps);
  const reports = new ReportService(new DrizzleReportRepository(context.db));
  const research = new ResearchService(context.db, { offline: context.offline });
  const analysis = new AnalysisService({
    research,
    env: context.env,
    fetchImpl: context.fetchImpl,
    offline: context.offline,
  });
  return { ...context, reports, research, analysis };
}
