import { clamp } from '~/shared/format';
import type { QueryProfile } from '~/server/modules/research/domain/query-profile';

const NOISE_PATTERN =
  /(dibunuh|pembunuhan|tewas|ditangkap|pelaku|tersangka|polisi|kecelakaan|narkoba|pencurian|perampokan|mayat|divonis|penjara|penganiayaan|bunuh diri|korban jiwa|pemerkosaan|sidang|pembacokan|pengeroyokan|kebakaran|terbakar|ledakan|terluka|luka bakar|link video|link nonton|video asli|murder|killed|arrested|police|accident|fire|burned|explosion|injury|robbery|drugs)/i;

export function relevanceScore(text: string, profile: QueryProfile): number {
  const lower = ` ${text.toLowerCase()} `;
  let raw = 0;
  for (const [token, weight] of profile.weights) {
    if (lower.includes(token)) raw += weight;
  }
  if (profile.ideaCore.includes(' ') && lower.includes(profile.ideaCore)) raw += 2;
  const ideaTotal = profile.ideaTokens.length * 3;
  const categoryTotal = [...profile.weights.values()].reduce((sum, weight) => sum + weight, 0);
  const denominator = clamp(ideaTotal || categoryTotal, 4, 10);
  return clamp(raw / denominator, 0, 1);
}

/**
 * News-specific relevance: requires at least one strong keyword in the TITLE
 * (not just the snippet), demotes snippet-only matches, and drops crime/accident
 * stories that merely mention a matching topic.
 */
export function evaluateNewsRelevance(
  title: string,
  snippet: string | undefined,
  profile: QueryProfile,
): { relevance: number; accepted: boolean } {
  if (NOISE_PATTERN.test(title) || NOISE_PATTERN.test(snippet ?? '')) return { relevance: 0, accepted: false };
  const titleText = ` ${title.toLowerCase()} `;
  const snippetText = ` ${(snippet ?? '').toLowerCase()} `;
  const hasStrongWeights = [...profile.weights.values()].some((weight) => weight >= 1.8);
  let titleRaw = 0;
  let snippetRaw = 0;
  let strongInTitle = false;
  for (const [token, weight] of profile.weights) {
    if (titleText.includes(token)) {
      titleRaw += weight;
      if (weight >= 1.8 || !hasStrongWeights) strongInTitle = true;
    }
    if (snippetText.includes(token)) snippetRaw += weight;
  }
  if (profile.ideaCore.includes(' ') && titleText.includes(profile.ideaCore)) {
    titleRaw += 2;
    strongInTitle = true;
  }
  const ideaTotal = profile.ideaTokens.length * 3;
  const categoryTotal = [...profile.weights.values()].reduce((sum, weight) => sum + weight, 0);
  const denominator = clamp(ideaTotal || categoryTotal, 4, 10);
  const relevance = clamp((titleRaw + 0.3 * snippetRaw) / denominator, 0, 1);
  return { relevance, accepted: strongInTitle && titleRaw > 0 && relevance >= 0.2 };
}
