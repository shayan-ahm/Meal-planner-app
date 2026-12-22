// "Pick for me", Swap and Plan my week: guesses what the person would have chosen anyway.
// It learns from the meals they cook and heart. About one pick in five is something new.
import { RECIPES } from '../data/recipes';
import { fits, info, isMeat, needs, newItemsFor, prefRank, recipe, sharedFor } from './logic';
import { canPrep, planMinutes, prepPlan } from './prepPlan';
import type { AppState, PlanEntry, Recipe } from './types';
import { DAY, disliked, eatsVeg, partsOf, type Part } from './variety';

/** One pick in this many is something new, at most one per set. */
const NEW_ONE_IN = 5;
/** A meal cooked this recently isn't picked again yet. */
const REST_DAYS = 14;
/** Weight of cooked and hearted meals at which we trust what we've learned completely. */
const KNOW_WELL = 8;
/** Meal prep: longest session we'd suggest for 2 and for 3 meals, in minutes. */
const PREP_TIME = 90, PREP_TIME_3 = 120;

/** What makes a meal "their kind of meal". */
const LIKE: [Part, number][] = [['protein', 0.3], ['cuisine', 0.3], ['dish', 0.25], ['carb', 0.15]];

/** Quick, well-known meals to start with, until the app knows someone. Some for every diet. */
const STARTERS = new Set(('chicken_parm bolognese beef_tacos fajitas teriyaki_chicken butter_chicken salmon chicken_soup carbonara fried_rice '
  + 'smash_burgers mac_and_cheese chicken_caesar beef_broccoli burrito_bowl turkey_chili greek_pitas tomato_pasta shrimp_scampi '
  + 'margherita_pizza fish_tacos quesadilla sweet_tacos bean_chili chana_masala tofu_stirfry curry lentil_bolognese').split(' '));

type Taste = {
  /** 0 = brand new, 1 = we know them well */
  known: number;
  /** 0 to 1: how much a meal is their kind of meal */
  like: (r: Recipe) => number;
  /** they've cooked or hearted this protein before */
  usual: (r: Recipe) => boolean;
  /** how much they've cooked and hearted this exact meal */
  weight: Map<string, number>;
};

/** Cooked meals count more the more recent they are (half after two months); a heart counts as two. */
function tasteOf(S: AppState, now: number): Taste {
  const weight = new Map<string, number>();
  const add = (id: string, w: number) => { const r = recipe(id); if (r) weight.set(r.id, (weight.get(r.id) || 0) + w); };
  for (const x of S.log || []) add(x.r, 0.5 ** (Math.max(0, now - x.at) / (60 * DAY)));
  for (const id of S.favs) add(id, 2);
  for (const id of [...weight.keys()]) if (disliked(S, id)) weight.delete(id);

  const by = {} as Record<Part, Map<string, number>>;
  let total = 0;
  for (const [p] of LIKE) by[p] = new Map();
  for (const [id, w] of weight) {
    total += w;
    const parts = partsOf(recipe(id)!);
    for (const [p] of LIKE) for (const k of parts[p]) by[p].set(k, (by[p].get(k) || 0) + w);
  }
  const top = {} as Record<Part, number>;
  for (const [p] of LIKE) top[p] = Math.max(1e-9, ...by[p].values());
  return {
    known: Math.min(1, total / KNOW_WELL),
    like: (r) => LIKE.reduce((sum, [p, w]) => {
      const ks = partsOf(r)[p];
      // No carbs at all is neither a match nor a miss.
      return sum + w * (ks.length ? Math.max(...ks.map((k) => (by[p].get(k) || 0) / top[p])) : 0.3);
    }, 0),
    usual: (r) => partsOf(r).protein.some((k) => by.protein.has(k)),
    weight,
  };
}

/**
 * Adds `count` meals to the plan. `avoid` holds meals not to use (the set just finished).
 */
export function pickForMe(S: AppState, count: number, rand: () => number = Math.random, avoid: string[] = [], now = Date.now()): PlanEntry[] {
  const plan = S.plan.slice();
  const taste = tasteOf(S, now);
  // Which of these picks is the new one, if any. Not before we know what's usual for them.
  const fresh = taste.known >= 0.6 && rand() < count / NEW_ONE_IN ? Math.floor(rand() * count) : -1;
  for (let k = 0; k < count; k++) {
    const id = pickOne(S, plan, new Set(avoid), rand, taste, now, k === fresh);
    if (!id) break;
    plan.push({ r: id, s: S.hh });
  }
  return plan;
}

/**
 * Swaps one meal in the plan for another they'd likely choose. `skip` holds meals already
 * swapped away, so repeated taps keep giving new ideas. Returns null when nothing else fits.
 */
export function swapMeal(S: AppState, id: string, skip: string[] = [], rand: () => number = Math.random, now = Date.now()): PlanEntry[] | null {
  const at = S.plan.findIndex((e) => e.r === id);
  if (at < 0) return null;
  const rest = S.plan.filter((e) => e.r !== id);
  const next = pickOne(S, rest, new Set([id, ...skip]), rand, tasteOf(S, now), now, false);
  if (!next) return null;
  const plan = S.plan.slice();
  plan[at] = { r: next, s: S.plan[at].s };
  return plan;
}

/** Dinners that would go well in one cooking session with `chosen`. `skip` = already on the screen, or seen. */
export function prepIdeas(S: AppState, chosen: PlanEntry[], n: number, skip: string[], rand: () => number = Math.random, now = Date.now()): string[] {
  const taste = tasteOf(S, now), out: string[] = [];
  while (out.length < n) {
    const id = pickOne(S, chosen, new Set([...skip, ...out]), rand, taste, now, false, true);
    if (!id) break;
    out.push(id);
  }
  return out;
}

function pickOne(S: AppState, plan: PlanEntry[], exclude: Set<string>, rand: () => number, taste: Taste, now: number, fresh: boolean, prep = false): string | null {
  const planned = plan.map((e) => recipe(e.r)).filter(Boolean) as Recipe[];
  const taken = new Set(planned.map((r) => r.id));
  let pool = RECIPES.filter((r) => !taken.has(r.id) && !exclude.has(r.id) && info(r).type === 'Meal' && fits(r, S.prefs));
  // Each of these is dropped rather than leaving nothing to pick.
  const prefer = (keep: (r: Recipe) => boolean) => { const p = pool.filter(keep); if (p.length) pool = p; };
  prefer((r) => !disliked(S, r.id));
  if (eatsVeg(S)) prefer((r) => info(r).veg);
  // Flexitarian: at most about one meat meal in three.
  if (S.prefs.diet === 'flexitarian' && planned.filter(isMeat).length >= Math.floor(planned.length / 3) + 1) prefer((r) => !isMeat(r));
  const rested = new Set((S.log || []).filter((x) => now - x.at < REST_DAYS * DAY).map((x) => recipe(x.r)?.id));
  prefer((r) => !rested.has(r.id));
  if (fresh) prefer((r) => !taste.weight.has(r.id));
  // Meal prep: dinners that keep well and can be cooked together, in a reasonable time.
  if (prep) {
    pool = pool.filter((r) => canPrep(r.id));
    const limit = plan.length === 1 ? PREP_TIME : PREP_TIME_3;
    if (plan.length) prefer((r) => { const p = prepPlan([...plan.map((e) => e.r), r.id].map((id) => ({ r: id, s: 4 }))); return !!p && planMinutes(p) <= limit; });
  }
  if (!pool.length) return null;

  const n = needs(plan);
  const same = (r: Recipe, p: Part) => planned.filter((o) => partsOf(o)[p].some((k) => k !== 'other' && partsOf(r)[p].includes(k))).length;
  const top = pool
    .map((r) => {
      const like = taste.like(r);
      // The new one is half familiar: a cuisine they like with another protein, say. Not a leap.
      const fit = fresh ? 1 - Math.abs(like - 0.45) * 3
        : like + ((taste.weight.get(r.id) || 0) >= 1 ? 0.1 : 0) - (taste.usual(r) ? 0 : 0.3);
      const start = (STARTERS.has(r.id) ? 0.35 : 0) + (r.t <= 30 ? 0.15 : 0);
      // One set still shouldn't be the same dinner four times.
      const repeat = same(r, 'protein') * 0.18 + same(r, 'cuisine') * 0.1 + same(r, 'dish') * 0.08;
      // Cuisines picked in Settings, nutrition limits, and a shorter grocery list.
      const extra = -prefRank(r, S.prefs) / 4000 + sharedFor(r, n) * 0.02 - newItemsFor(r, n) * 0.01;
      return { id: r.id, x: taste.known * fit + (1 - taste.known) * start - repeat + extra + rand() * 0.12 };
    })
    .sort((a, b) => b.x - a.x)
    .slice(0, 4);
  return top[Math.floor(rand() * top.length)].id;
}
