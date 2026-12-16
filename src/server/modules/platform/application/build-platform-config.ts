import type { AppConfig, ExampleIdea } from '~/shared/types';
import { BANDUNG_CITY, BANDUNG_DISTRICTS } from '~/shared/data/bandung';
import { CATEGORY_OPTIONS, getCategory } from '~/shared/data/categories';
import { PROVIDER_PRESETS } from '~/server/modules/ai';
import { SOURCE_CATEGORY_LABELS, SOURCE_REGISTRY } from '~/server/modules/research';
import { REPORT_VERSION } from '~/server/modules/analysis';
import { getEnvStatus } from '~/server/modules/ai';

const EXAMPLES: ExampleIdea[] = [
  {
    idea: 'Sell smashed fried chicken with garlic chili oil and jumbo portions',
    categoryId: 'fried-chicken',
    label: 'Fried chicken',
  },
  { idea: 'Palm sugar iced milk coffee for students and office workers', categoryId: 'coffee-drinks', label: 'Coffee drinks' },
  { idea: 'Creamy seblak with mozzarella topping for late-night cravings', categoryId: 'spicy-snacks', label: 'Spicy snacks' },
  { idea: 'Chicken mentai dimsum and frozen packs for families', categoryId: 'dimsum-frozen', label: 'Dimsum' },
  { idea: 'Chicken sambal matah rice bowls for office lunches', categoryId: 'healthy-bowls', label: 'Healthy bowls' },
];

/** Build the public app configuration consumed by the frontend. */
export function buildPlatformConfig(env: Record<string, string | undefined>, offline: boolean): AppConfig {
  return {
    app: {
      name: 'MarketPilot',
      version: REPORT_VERSION,
      tagline: 'Business idea, pricing, COGS, and location research for Bandung — powered by free data and any AI provider.',
    },
    providers: PROVIDER_PRESETS,
    env: getEnvStatus(env),
    categories: CATEGORY_OPTIONS.map((option) => {
      const category = getCategory(option.id);
      return {
        id: option.id,
        label: option.label,
        shortLabel: option.shortLabel,
        description: category.description,
        priceBand: category.priceBand,
        suggestedPrice: category.suggestedPrice,
        demand: category.demand,
      };
    }),
    city: {
      ...BANDUNG_CITY,
      districts: BANDUNG_DISTRICTS.map((district) => ({
        id: district.id,
        code: district.code,
        name: district.name,
        population2024: district.population2024,
        growthPct: district.growthPct,
        hotspots: district.hotspots,
        character: district.character,
      })),
    },
    sources: SOURCE_REGISTRY,
    sourceCategoryLabels: SOURCE_CATEGORY_LABELS,
    examples: EXAMPLES,
    offline,
  };
}
