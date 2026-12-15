import { t } from 'elysia';
import { BriefSchema } from './brief';
import { SettingsSchema } from './ai';

export const AnalyzeBodySchema = t.Object(
  {
    brief: BriefSchema,
    settings: t.Optional(t.Union([SettingsSchema, t.Null()])),
    refresh: t.Optional(t.Boolean()),
  },
  { additionalProperties: false },
);
