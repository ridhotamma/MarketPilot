import { BUSINESS_TEMPLATES } from '~/shared/data/templates/catalog';
import type { BusinessTemplate } from '~/shared/data/templates/types';

export type { BusinessTemplate };
export { BUSINESS_TEMPLATES };

export const TEMPLATE_OPTIONS = BUSINESS_TEMPLATES.map((template) => ({
  id: template.id,
  label: template.label,
  shortLabel: template.shortLabel,
}));

export function getTemplate(id: string): BusinessTemplate {
  return BUSINESS_TEMPLATES.find((template) => template.id === id) ?? BUSINESS_TEMPLATES[BUSINESS_TEMPLATES.length - 1]!;
}

/** Lightweight keyword detection when a user types an idea without choosing a template. */
export function detectTemplate(idea: string): BusinessTemplate {
  const text = ` ${idea.toLowerCase()} `;
  let best: BusinessTemplate | null = null;
  let bestScore = 0;
  for (const template of BUSINESS_TEMPLATES) {
    if (template.id === 'general') continue;
    let score = 0;
    for (const keyword of template.keywords) {
      if (text.includes(keyword.toLowerCase())) score += keyword.length > 6 ? 3 : 2;
    }
    for (const synonym of template.synonyms) {
      if (text.includes(synonym.toLowerCase())) score += 1;
    }
    if (score > bestScore) {
      best = template;
      bestScore = score;
    }
  }
  return bestScore >= 2 && best ? best : getTemplate('general');
}
