// What a meal is made of, how varied a group of meals is, and ideas for something different.
// Used by Past meals and by "Pick for me". Counts meals, never how much someone ate.
import { RECIPES } from '../data/recipes';
import { lower, t } from '../i18n';
import { dishTypes, FILTER_GROUPS, fits, info, recipe, shortName } from './logic';
import type { AppState, Cooked, Prefs, Recipe } from './types';

export const DAY = 864e5;

// Different forms of the same food count once.
const SAME: Record<string, string> = {
  canned_tomato: 'tomato', marinara: 'tomato', red_onion: 'onion', green_lentils: 'lentils',
  egg_noodles: 'rice_noodles', burger_buns: 'bread', corn_tortillas: 'tortillas', naan: 'pita',
};
const PRODUCE = new Set(('bell_pepper broccoli spinach tomato cucumber carrot romaine avocado banana berries zucchini cauliflower mushrooms kale '
  + 'cabbage green_beans eggplant orange bean_sprouts celery broccolini bok_choy apples pineapple onion frozen_peas edamame '
  + 'black_beans chickpeas kidney_beans cannellini lentils').split(' '));
const CARBS = new Set('rice pasta oats quinoa rice_noodles couscous bread pita tortillas rice_paper potato sweet_potato corn dumplings'.split(' '));

export type Part = 'protein' | 'veg' | 'carb' | 'cuisine' | 'dish';
export const PARTS: Part[] = ['protein', 'veg', 'carb', 'cuisine', 'dish'];

const from = (r: Recipe, set: Set<string>) => [...new Set(r.i.map(([id]) => SAME[id] || id))].filter((id) => set.has(id));
const partCache = new Map<string, Record<Part, string[]>>();
/** The five things about a meal that make it feel the same as, or different from, another. */
export function partsOf(r: Recipe): Record<Part, string[]> {
  let p = partCache.get(r.id);
  if (!p) {
    const f = info(r), dish = [...dishTypes(r)][0];
    p = { protein: [f.protein], veg: from(r, PRODUCE), carb: from(r, CARBS), cuisine: f.cui ? [f.cui] : [], dish: [dish || 'other'] };
    partCache.set(r.id, p);
  }
  return p;
}

const KIND = new Map(FILTER_GROUPS.find((g) => g.k === 'kind')!.opts.map(([k, , label]) => [k, label]));
/** The name to show for one of them, in the person's language. */
export function partName(p: Part, k: string): string {
  if (p === 'veg' || p === 'carb') return shortName(k);
  if (p === 'dish') return KIND.has(k) ? t(KIND.get(k)!) : t('Mains with sides');
  return t(k === 'Veggie-packed' ? 'Veggie' : k);
}

/** The same, for the middle of a sentence. Cuisines are names, so they keep their capital. */
export const partWord = (p: Part, k: string) => (p === 'cuisine' ? partName(p, k) : lower(partName(p, k)));

/** How often each kind comes up, most first. */
export function tally(meals: Recipe[], p: Part): [string, number][] {
  const n = new Map<string, number>();
  for (const r of meals) for (const k of partsOf(r)[p]) n.set(k, (n.get(k) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]);
}

/* ---------- Variety score ---------- */

/** Fewer meals than this says nothing about variety, so there's no score. */
export const MIN_MEALS = 3;

// Different kinds that count as "plenty": [in a week, in a month].
const PLENTY: Record<Part, [number, number]> = { protein: [4, 5], veg: [12, 18], carb: [3, 4], cuisine: [3, 4], dish: [3, 4] };

let poolFor: Prefs | null = null;
let pool: Record<Part, number>;
/** How many kinds the person's diet leaves to choose from, so a vegan isn't marked down for no fish. */
function available(P: Prefs) {
  if (poolFor !== P) {
    const rs = RECIPES.filter((r) => info(r).type === 'Meal' && fits(r, P));
    pool = Object.fromEntries(PARTS.map((p) => [p, tally(rs, p).length])) as Record<Part, number>;
    poolFor = P;
  }
  return pool;
}

export type PartScore = { part: Part; level: number; kinds: [string, number][] };
export type Variety = { score: number; parts: PartScore[] };

/**
 * Variety out of 10: the average of five equal parts. Each part looks at how many different
 * kinds there were and how evenly they were spread (six chicken meals and one fish is still
 * mostly chicken). Null under three meals.
 */
export function varietyOf(meals: Recipe[], P: Prefs, month: boolean): Variety | null {
  const n = meals.length;
  if (n < MIN_MEALS) return null;
  const left = available(P);
  const parts: PartScore[] = [];
  for (const part of PARTS) {
    if (left[part] < 2) continue; // the diet leaves no choice here
    const kinds = tally(meals, part);
    const total = kinds.reduce((a, [, k]) => a + k, 0);
    const even = total ? (total * total) / kinds.reduce((a, [, k]) => a + k * k, 0) : 0;
    const plenty = Math.min(PLENTY[part][month ? 1 : 0], left[part], part === 'veg' ? Math.round(n * 2.5) : n);
    parts.push({ part, kinds, level: Math.min(1, (part === 'veg' ? kinds.length : even) / plenty) });
  }
  if (!parts.length) return null;
  const avg = parts.reduce((a, x) => a + x.level, 0) / parts.length;
  return { score: Math.max(1, Math.round(avg * 10)), parts };
}

/* ---------- Weeks and months ---------- */

export type Span = 'week' | 'month';
export type Period = { from: number; to: number; meals: Recipe[]; kcal: number | null; prot: number | null; variety: Variety | null };

/** The last few weeks (Sunday to Saturday) or months, oldest first; the last one is now. */
export function periods(log: Cooked[], P: Prefs, span: Span, count: number, now = Date.now()): Period[] {
  const d = new Date(now);
  // Calendar steps rather than fixed lengths, so clock changes and short months land right.
  const start = (back: number) => (span === 'month'
    ? new Date(d.getFullYear(), d.getMonth() - back, 1)
    : new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay() - back * 7)).getTime();
  return Array.from({ length: count }, (_, i) => {
    const a = start(count - 1 - i), b = start(count - 2 - i);
    const meals = log.filter((x) => x.at >= a && x.at < b).map((x) => recipe(x.r)).filter(Boolean) as Recipe[];
    const m = meals.map((r) => info(r).macro).filter(Boolean) as { kcal: number; prot: number }[];
    const avg = (k: 'kcal' | 'prot') => (m.length ? m.reduce((s, x) => s + x[k], 0) / m.length : null);
    const kcal = avg('kcal'), prot = avg('prot');
    return {
      from: a, to: b, meals, variety: varietyOf(meals, P, span === 'month'),
      kcal: kcal === null ? null : Math.round(kcal / 10) * 10, prot: prot === null ? null : Math.round(prot),
    };
  });
}

/* ---------- Something different ---------- */

export type Idea = { r: Recipe; fresh: string[] };

/** Meals that fit the person's settings and bring the most they haven't cooked in the last month. */
export function somethingDifferent(S: AppState, count: number, now = Date.now(), rand: () => number = Math.random): Idea[] {
  const lately = (S.log || []).filter((x) => now - x.at < 30 * DAY).map((x) => recipe(x.r)).filter(Boolean) as Recipe[];
  const skip = new Set([...lately.map((r) => r.id), ...S.plan.map((e) => e.r)]);
  const veg = eatsVeg(S);
  const cands = RECIPES.filter((r) => info(r).type === 'Meal' && !skip.has(r.id) && !disliked(S, r.id) && (!veg || info(r).veg) && fits(r, S.prefs));
  const seen = Object.fromEntries(PARTS.map((p) => [p, new Set(tally(lately, p).map(([k]) => k))])) as Record<Part, Set<string>>;
  const out: Idea[] = [];
  while (out.length < count) {
    const best = cands
      .filter((r) => !out.some((x) => x.r.id === r.id))
      .map((r) => {
        const fresh = PARTS.map((p) => partsOf(r)[p].filter((k) => !seen[p].has(k) && k !== 'other').map((k) => partWord(p, k)));
        const all = fresh.flat();
        return { r, fresh: all, x: fresh.filter((f) => f.length).length * 3 + Math.min(all.length, 4) + rand() * 2 };
      })
      .filter((x) => x.fresh.length)
      .sort((a, b) => b.x - a.x)[0];
    if (!best) break;
    out.push({ r: best.r, fresh: best.fresh });
    for (const p of PARTS) partsOf(best.r)[p].forEach((k) => seen[p].add(k));
  }
  return out;
}

/** Rated 1 or 2 stars, and not a favourite. */
export const disliked = (S: AppState, id: string) => {
  const stars = S.reviews[id]?.stars || 0;
  return stars > 0 && stars <= 2 && !S.favs.includes(id);
};

/** Has cooked and hearted plenty of meals and never one with meat or fish: don't suggest those, whatever Settings says. */
export function eatsVeg(S: AppState): boolean {
  const log = S.log || [];
  if (log.length < 8) return false;
  return [...log.map((x) => x.r), ...S.favs].every((id) => { const r = recipe(id); return !r || info(r).veg; });
}
