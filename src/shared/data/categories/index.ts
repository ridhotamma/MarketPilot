import type { AudienceWeights, CategoryTemplate } from '~/shared/data/categories/types';
import { friedChickenCategory } from '~/shared/data/categories/definitions/fried-chicken';
import { coffeeDrinksCategory } from '~/shared/data/categories/definitions/coffee-drinks';
import { spicySnacksCategory } from '~/shared/data/categories/definitions/spicy-snacks';
import { dimsumFrozenCategory } from '~/shared/data/categories/definitions/dimsum-frozen';
import { chickenNoodlesCategory } from '~/shared/data/categories/definitions/chicken-noodles';
import { friedRiceCategory } from '~/shared/data/categories/definitions/fried-rice';
import { bananaFrittersCategory } from '~/shared/data/categories/definitions/banana-fritters';
import { healthyBowlsCategory } from '~/shared/data/categories/definitions/healthy-bowls';
import { dessertsBakeryCategory } from '~/shared/data/categories/definitions/desserts-bakery';
import { meatballSoupCategory } from '~/shared/data/categories/definitions/meatball-soup';
import { generalCategory } from '~/shared/data/categories/definitions/general';

export type { CategoryTemplate, AudienceWeights };
export { DEFAULT_FIXED_COSTS } from '~/shared/data/categories/helpers';

/**
 * Food & beverage category playbooks for local businesses in Bandung.
 * Ingredient prices, demand scenarios, and personas are planning assumptions at
 * Bandung price levels (2025–2026), not live price surveys. Every number is editable.
 */
export const CATEGORIES: CategoryTemplate[] = [
  friedChickenCategory,
  coffeeDrinksCategory,
  spicySnacksCategory,
  dimsumFrozenCategory,
  chickenNoodlesCategory,
  friedRiceCategory,
  bananaFrittersCategory,
  healthyBowlsCategory,
  dessertsBakeryCategory,
  meatballSoupCategory,
  generalCategory,
];

export function getCategory(id: string): CategoryTemplate {
  return CATEGORIES.find((category) => category.id === id) ?? CATEGORIES[CATEGORIES.length - 1]!;
}

/** Lightweight keyword detection when a user types an idea without choosing a category. */
export function detectCategory(idea: string): CategoryTemplate {
  const text = ` ${idea.toLowerCase()} `;
  let best: CategoryTemplate | null = null;
  let bestScore = 0;
  for (const category of CATEGORIES) {
    if (category.id === 'general') continue;
    let score = 0;
    for (const keyword of category.keywords) {
      if (text.includes(keyword.toLowerCase())) score += keyword.length > 6 ? 3 : 2;
    }
    for (const synonym of category.synonyms) {
      if (text.includes(synonym.toLowerCase())) score += 1;
    }
    if (score > bestScore) {
      best = category;
      bestScore = score;
    }
  }
  return bestScore >= 2 && best ? best : getCategory('general');
}

export const CATEGORY_OPTIONS = CATEGORIES.map((category) => ({
  id: category.id,
  label: category.label,
  shortLabel: category.shortLabel,
}));

/** How much each buyer segment matters per category (sums to 1). */
export const CATEGORY_AUDIENCE_WEIGHTS: Record<string, AudienceWeights> = {
  'fried-chicken': { students: 0.25, youngProfessionals: 0.28, families: 0.3, tourists: 0.17 },
  'coffee-drinks': { students: 0.32, youngProfessionals: 0.34, families: 0.08, tourists: 0.26 },
  'spicy-snacks': { students: 0.36, youngProfessionals: 0.28, families: 0.24, tourists: 0.12 },
  'dimsum-frozen': { students: 0.28, youngProfessionals: 0.3, families: 0.27, tourists: 0.15 },
  'chicken-noodles': { students: 0.25, youngProfessionals: 0.25, families: 0.38, tourists: 0.12 },
  'fried-rice': { students: 0.24, youngProfessionals: 0.28, families: 0.28, tourists: 0.2 },
  'banana-fritters': { students: 0.28, youngProfessionals: 0.24, families: 0.3, tourists: 0.18 },
  'healthy-bowls': { students: 0.24, youngProfessionals: 0.38, families: 0.24, tourists: 0.14 },
  'desserts-bakery': { students: 0.26, youngProfessionals: 0.28, families: 0.18, tourists: 0.28 },
  'meatball-soup': { students: 0.24, youngProfessionals: 0.24, families: 0.36, tourists: 0.16 },
  general: { students: 0.25, youngProfessionals: 0.28, families: 0.29, tourists: 0.18 },
};

export const SEGMENT_LABELS: Record<keyof AudienceWeights, string> = {
  students: 'Students',
  youngProfessionals: 'Young professionals',
  families: 'Families',
  tourists: 'Tourists',
};
