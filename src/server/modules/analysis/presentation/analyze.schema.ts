import { t } from 'elysia';
import { SettingsSchema } from '~/server/modules/ai';

export const ChannelSchema = t.Union([
  t.Literal('online'),
  t.Literal('in-person'),
  t.Literal('delivery'),
  t.Literal('partnerships'),
]);

export const ManualSignalSchema = t.Object(
  {
    title: t.Optional(t.String({ maxLength: 200 })),
    url: t.Optional(t.String({ maxLength: 500 })),
    text: t.Optional(t.String({ maxLength: 1200 })),
  },
  { additionalProperties: false },
);

export const BriefSchema = t.Object(
  {
    idea: t.String({ minLength: 3, maxLength: 400 }),
    categoryId: t.Optional(t.String({ maxLength: 60 })),
    location: t.String({ minLength: 1, maxLength: 120 }),
    regionCode: t.Optional(t.String({ maxLength: 2, pattern: '^[A-Za-z]{2}$' })),
    budget: t.Number({ minimum: 0, maximum: 1_000_000_000 }),
    targetPrice: t.Optional(t.Number({ minimum: 0, maximum: 1_000_000_000 })),
    channels: t.Optional(t.Array(ChannelSchema, { maxItems: 4 })),
    notes: t.Optional(t.String({ maxLength: 800 })),
    manualSignals: t.Optional(t.Array(ManualSignalSchema, { maxItems: 3 })),
    areas: t.Optional(t.Array(t.String({ maxLength: 80 }), { maxItems: 8 })),
  },
  { additionalProperties: false },
);

export const AnalyzeBodySchema = t.Object(
  {
    brief: BriefSchema,
    settings: t.Optional(t.Union([SettingsSchema, t.Null()])),
    refresh: t.Optional(t.Boolean()),
  },
  { additionalProperties: false },
);
