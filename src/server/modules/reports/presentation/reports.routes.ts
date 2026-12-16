import { Elysia } from 'elysia';
import type { ReportService } from '~/server/modules/reports/application/report.service';
import { ReportIdParamsSchema } from '~/server/modules/reports/presentation/reports.schema';

/** Reports HTTP boundary: saved-report CRUD. */
export function createReportsRoutes(reports: ReportService) {
  return new Elysia({ name: 'reports' })
    .get('/reports', () => ({ reports: reports.list(30) }))
    .get(
      '/reports/:id',
      ({ params, set }) => {
        const report = reports.get(params.id);
        if (!report) {
          set.status = 404;
          return { error: 'Report not found.', code: 'not_found' };
        }
        return { report };
      },
      { params: ReportIdParamsSchema },
    )
    .delete(
      '/reports/:id',
      ({ params, set }) => {
        if (!reports.delete(params.id)) {
          set.status = 404;
          return { error: 'Report not found.', code: 'not_found' };
        }
        return { deleted: true, id: params.id };
      },
      { params: ReportIdParamsSchema },
    )
    .delete('/reports', () => ({ deleted: reports.clear() }));
}
