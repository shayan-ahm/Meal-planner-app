// "Pick for me", Swap and Plan my week.
// Variety comes first (person, Dec 24: "it picks very similar stuff, it shouldn't!"): every pick is
// drawn at random from all the meals that fit, and anything it shares with the meals already in the
// plan (protein, cuisine, kind of dish, carbs, vegetables) makes it less likely. Meals from the last
// few sets rest for a while. Favourites get a small nudge, never enough to bring the same few back.
import { AROMATICS, RECIPES } from '../data/recipes';
import { dishTypes, fits, info, ing, isMeat, needs, newItemsFor, recipe } from './logic';
import type { AppState, PlanEntry, Recipe } from './types';
import { disliked } from './variety';

/**
 * Adds `count` meals to the plan. `avoid` holds meals not to use, like the set being replaced.
 */
export function pickForMe(S: AppState, count: number, rand: () => number = Math.random, avoid: string[] = []): PlanEntry[] {
  const plan = S.plan.slice();
  for (let k = 0; k < count; k++) {
    const id = pickOne(S, plan, new Set(avoid), rand);
    if (!id) break;
    plan.push({ r: id, s: S.hh });
  }
  return plan;
}

/**
 * Swaps one meal in the plan for another that fits, using the same variety rules as
 * "Pick for me". `skip` holds meals already swapped away, so repeated taps keep giving
 * new ideas. Returns null when nothing else fits.
 */
export function swapMeal(S: AppState, id: string, skip: string[] = [], rand: () => number = Math.random): PlanEntry[] | null {
  const at = S.plan.findIndex((e) => e.r === id);
  if (at < 0) return null;
  const rest = S.plan.filter((e) => e.r !== id);
  const next = pickOne(S, rest, new Set([id, ...skip]), rand);
  if (!next) return null;
  const plan = S.plan.slice();
  plan[at] = { r: next, s: S.plan[at].s };
  return plan;
}

const CARBS = new Set(['rice', 'pasta', 'oats', 'quinoa', 'egg_noodles', 'rice_noodles', 'couscous', 'bread', 'burger_buns', 'pita', 'naan', 'tortillas', 'corn_tortillas', 'rice_paper', 'potato', 'sweet_potato', 'corn', 'dumplings']);

/** What makes two meals feel alike, and how much less likely one shared thing makes a pick (0 to 1). */
const ALIKE: [number, (r: Recipe) => string[]][] = [
  [0.1, (r) => [info(r).protein]],
  [0.35, (r) => { const d = [...dishTypes(r)]; return d.length ? d : ['plate']; }],
  [0.5, (r) => r.i.map(([id]) => id).filter((id) => CARBS.has(id))],
  [0.7, (r) => r.i.map(([id]) => id).filter((id) => { const g = ing(id); return g?.aisle === 'Produce' && !g.staple && !AROMATICS.has(id) && !CARBS.has(id); })],
];

/** Meals picked or added lately, newest first: the ones on screen, then those shown before, then Past meals. */
const lately = (S: AppState) => [...new Set([...(S.recent || []), ...(S.past || []).flatMap((p) => p.meals.map((m) => m.r))])];

function pickOne(S: AppState, plan: PlanEntry[], exclude: Set<string>, rand: () => number): string | null {
  const planned = plan.map((e) => recipe(e.r)).filter(Boolean) as Recipe[];
  const taken = new Set(planned.map((r) => r.id));
  const n = needs(plan);
  const all = RECIPES.filter((r) => !taken.has(r.id) && !exclude.has(r.id) && fits(r, S.prefs) && info(r).type === 'Meal');
  if (!all.length) return null;
  let pool = all;
  // Each of these is dropped rather than leaving nothing to pick.
  const prefer = (keep: (r: Recipe) => boolean) => { const p = pool.filter(keep); if (p.length) pool = p; };
  prefer((r) => !disliked(S, r.id));
  // Rest what was suggested lately, but never more than half of what fits (strict diets have few meals).
  const fitting = new Set(all.map((r) => r.id));
  const rest = new Set(lately(S).filter((id) => fitting.has(id)).slice(0, Math.floor(all.length / 2)));
  prefer((r) => !rest.has(r.id));
  // Never the same protein twice while there's another one to offer.
  const used = new Set(planned.map((r) => info(r).protein));
  prefer((r) => !used.has(info(r).protein));
  // Flexitarian: at most about one meat meal in three.
  if (S.prefs.diet === 'flexitarian' && planned.filter(isMeat).length >= Math.floor(plan.length / 3) + 1) prefer((r) => !isMeat(r));

  const weights = pool.map((r) => {
    let w = 1;
    for (const [less, parts] of ALIKE) {
      const mine = parts(r);
      for (const o of planned) for (const k of parts(o)) if (mine.includes(k)) w *= less;
    }
    // Cuisines chosen in Settings may repeat; others shouldn't.
    const { cui } = info(r);
    if (S.prefs.cui.includes(cui)) w *= 10;
    else for (const o of planned) if (cui && info(o).cui === cui) w *= 0.2;
    // A light nudge towards a shorter grocery list.
    w *= 0.82 ** newItemsFor(r, n);
    if (S.favs.includes(r.id) || (S.reviews[r.id]?.stars || 0) >= 4) w *= 1.5;
    return w;
  });
  let x = rand() * weights.reduce((a, w) => a + w, 0);
  for (let k = 0; k < pool.length; k++) { x -= weights[k]; if (x < 0) return pool[k].id; }
  return pool[pool.length - 1].id;
}
