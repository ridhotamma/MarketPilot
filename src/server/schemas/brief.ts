import { t } from 'elysia';

export const ChannelSchema = t.Union([t.Literal('dine-in'), t.Literal('takeaway'), t.Literal('delivery'), t.Literal('catering')]);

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
    city: t.Optional(t.String({ maxLength: 80 })),
    budget: t.Number({ minimum: 0, maximum: 1_000_000_000_000 }),
    targetPrice: t.Optional(t.Number({ minimum: 0, maximum: 100_000_000 })),
    channels: t.Optional(t.Array(ChannelSchema, { maxItems: 4 })),
    notes: t.Optional(t.String({ maxLength: 800 })),
    manualSignals: t.Optional(t.Array(ManualSignalSchema, { maxItems: 3 })),
  },
  { additionalProperties: false },
);
