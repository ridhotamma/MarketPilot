import { t } from 'elysia';

export const ReportIdParamsSchema = t.Object({
  id: t.String({ minLength: 1, maxLength: 100, pattern: '^[A-Za-z0-9_-]+$' }),
});
