// Recipes and ingredients in other languages (src/i18n/recipes/<lang>/*.json).
// Anything not translated yet shows in English.
import { INGREDIENTS } from '../data/recipes';
import { lang, lower, type Lang } from './index';
import { CONTENT_AR } from './recipes/ar';
import { CONTENT_DE } from './recipes/de';
import { CONTENT_ES } from './recipes/es';
import { CONTENT_FA } from './recipes/fa';
import { CONTENT_FR } from './recipes/fr';
import { CONTENT_PT } from './recipes/pt';

/**
 * One recipe: n name, s steps (amounts written as {0}, {1}… in the order the English step has them),
 * t step titles, a short description, p chef's tip.
 */
export type RecipeText = { n?: string; s?: string[]; t?: string[]; a?: string; p?: string };
/**
 * r recipes by id. i ingredient names by id: "Name", or for things counted one by one
 * "Name|one|many" (or "one|many", where the name is the "one" form).
 * sub: what to buy instead, as a list in the same order as the English one.
 */
export type Content = { r: Record<string, RecipeText>; i: Record<string, string>; sub: Record<string, string[]> };

const ALL: Partial<Record<Lang, Content>> = { fr: CONTENT_FR, es: CONTENT_ES, pt: CONTENT_PT, de: CONTENT_DE, fa: CONTENT_FA, ar: CONTENT_AR };
const now = () => ALL[lang()];

export const recipeText = (id: string): RecipeText | undefined => now()?.r[id];

const forms = (id: string): string[] | null => {
  const x = now()?.i[id];
  if (!x) return null;
  const p = x.split('|');
  return p.length === 3 ? p : p.length === 2 ? [p[0], p[0], p[1]] : [p[0], p[0], p[0]];
};

/** An ingredient's name as shown on the grocery list. */
export const ingName = (id: string) => forms(id)?.[0] || INGREDIENTS[id]?.[0] || id;

/** The name after an amount: "2 tomatoes", "1 lime". Null in English (the English rules handle it). */
export function ingCountName(id: string, q: number): string | null {
  const f = forms(id);
  if (!f) return null;
  return lower(q <= 1.01 ? f[1] : f[2]);
}

/** What to buy instead: the translated parts, by their place in the English list. */
export const subParts = (id: string): string[] | undefined => now()?.sub[id];

/** True when some language other than English is on and has this recipe translated. */
export const hasText = () => lang() !== 'en' && !!now();
