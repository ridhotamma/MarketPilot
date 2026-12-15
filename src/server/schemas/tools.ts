import { t } from 'elysia';

export const ScrapeBodySchema = t.Object(
  {
    url: t.String({ minLength: 1, maxLength: 1000 }),
    refresh: t.Optional(t.Boolean()),
  },
  { additionalProperties: false },
);
