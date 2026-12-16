import type { AppConfig, ExampleIdea } from '~/shared/types';
import { BUSINESS_TEMPLATES } from '~/shared/data/templates';
import { PROVIDER_PRESETS } from '~/server/modules/ai';
import { SOURCE_CATEGORY_LABELS, SOURCE_REGISTRY } from '~/server/modules/research';
import { REPORT_VERSION } from '~/server/modules/analysis';
import { getEnvStatus } from '~/server/modules/ai';

const EXAMPLES: ExampleIdea[] = [
  {
    idea: 'Launch a subscription meal-prep service for busy professionals',
    categoryId: 'food-beverage',
    label: 'Food & beverage',
  },
  {
    idea: 'Open a neighborhood bike repair shop with same-day service',
    categoryId: 'local-services',
    label: 'Local services',
  },
  {
    idea: 'Sell minimalist desk accessories through an online store',
    categoryId: 'ecommerce',
    label: 'E-commerce',
  },
  {
    idea: 'Offer a bookkeeping subscription for independent studios',
    categoryId: 'professional-services',
    label: 'Professional services',
  },
  {
    idea: 'Build a lightweight scheduling tool for small clinics',
    categoryId: 'saas',
    label: 'SaaS',
  },
];

/** Build the public app configuration consumed by the frontend. */
export function buildPlatformConfig(env: Record<string, string | undefined>, offline: boolean): AppConfig {
  return {
    app: {
      name: 'MarketPilot',
      version: REPORT_VERSION,
      tagline:
        'Business idea, pricing, unit costs, and location research for any market — powered by free data and any AI provider.',
    },
    providers: PROVIDER_PRESETS,
    env: getEnvStatus(env),
    categories: BUSINESS_TEMPLATES.map((template) => ({
      id: template.id,
      label: template.label,
      shortLabel: template.shortLabel,
      description: template.description,
      priceBand: template.priceBand,
      suggestedPrice: template.suggestedPrice,
      demand: template.demand,
    })),
    sources: SOURCE_REGISTRY,
    sourceCategoryLabels: SOURCE_CATEGORY_LABELS,
    examples: EXAMPLES,
    offline,
  };
}
