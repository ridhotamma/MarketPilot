import { t } from 'elysia';

export const SettingsSchema = t.Object(
  {
    provider: t.Optional(t.String({ maxLength: 60 })),
    apiKey: t.Optional(t.String({ maxLength: 400 })),
    model: t.Optional(t.String({ maxLength: 160 })),
    baseUrl: t.Optional(t.String({ maxLength: 400 })),
  },
  { additionalProperties: false },
);

export const TestConnectionBodySchema = t.Object(
  {
    settings: t.Optional(t.Union([SettingsSchema, t.Null()])),
  },
  { additionalProperties: false },
);
