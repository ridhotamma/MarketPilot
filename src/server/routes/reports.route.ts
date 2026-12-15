import { Elysia } from 'elysia';
import type { Db } from '~/server/db';
import { clearReports, deleteReport, getReport, listReports } from '~/server/db';
import { ReportIdParamsSchema } from '~/server/schemas';

export function createReportsRoutes(db: Db) {
  return new Elysia({ name: 'reports' })
    .get('/reports', () => ({ reports: listReports(db, 30) }))
    .get(
      '/reports/:id',
      ({ params, set }) => {
        const record = getReport(db, params.id);
        if (!record) {
          set.status = 404;
          return { error: 'Report not found.', code: 'not_found' };
        }
        return { report: record.report };
      },
      { params: ReportIdParamsSchema },
    )
    .delete(
      '/reports/:id',
      ({ params, set }) => {
        const deleted = deleteReport(db, params.id);
        if (!deleted) {
          set.status = 404;
          return { error: 'Report not found.', code: 'not_found' };
        }
        return { deleted: true, id: params.id };
      },
      { params: ReportIdParamsSchema },
    )
    .delete('/reports', () => ({ deleted: clearReports(db) }));
}
