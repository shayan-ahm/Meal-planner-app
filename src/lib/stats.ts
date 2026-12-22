// Stats about the meals someone plans, never about what they ate: we can't know who ate, when, or
// what was changed while cooking. So everything is an average per serving of the recipes as written.
// Nothing extra is saved for this. It reads My meals and Past meals, which already carry dates.
import { info, recipe, type Macro } from './logic';
import type { AppState, Recipe } from './types';

export type StatRange = 'now' | 'week' | 'month';
export type Planned = { r: Recipe; at: number };

const DAY = 864e5;
/** Start of the day `ago` days before today, on the phone's clock (safe when the clocks change). */
const dayStart = (now: number, ago = 0) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ago); return d.getTime(); };

/**
 * Meals planned in the last 7 days or 4 weeks, including the ones in My meals now. A past set counts
 * on the day it was finished. One that was replaced within half a day with nothing cooked was just
 * someone looking for ideas ("New set" a few times in a row), so it doesn't count.
 */
export function plannedMeals(S: AppState, range: StatRange, now = Date.now()): Planned[] {
  const out: Planned[] = [];
  const add = (id: string, at: number) => { const r = recipe(id); if (r) out.push({ r, at }); };
  S.plan.forEach((e) => add(e.r, now));
  if (range === 'now') return out;
  const from = dayStart(now, range === 'week' ? 6 : 27);
  const past = S.past || [];
  past.forEach((set, k) => {
    if (set.at < from) return;
    const before = past[k + 1];
    const skipped = !!before && set.at - before.at < DAY / 2 && !set.meals.some((e) => e.cooked);
    if (!skipped) set.meals.forEach((e) => add(e.r, set.at));
  });
  return out;
}

export type Stats = {
  /** meals counted, and how many of them have nutrition data */
  count: number;
  known: number;
  avg: Macro;
  /** main ingredient -> number of meals, most first ('' = desserts and sweet breakfasts) */
  mains: [string, number][];
  /** meals planned more than once, most first */
  repeats: [Recipe, number][];
  minutes: number;
};

const ZERO: Macro = { kcal: 0, prot: 0, carb: 0, fat: 0, fib: 0, sug: 0, added: 0 };

export function summarize(meals: Planned[]): Stats {
  const macros = meals.map((m) => info(m.r).macro).filter(Boolean) as Macro[];
  const avg = { ...ZERO };
  for (const k of Object.keys(avg) as (keyof Macro)[]) avg[k] = macros.reduce((a, m) => a + m[k], 0) / Math.max(1, macros.length);
  const mains = new Map<string, number>();
  const times = new Map<Recipe, number>();
  for (const { r } of meals) {
    const p = info(r).protein;
    mains.set(p, (mains.get(p) || 0) + 1);
    times.set(r, (times.get(r) || 0) + 1);
  }
  const most = <K,>(m: Map<K, number>) => [...m].sort((a, b) => b[1] - a[1]);
  return {
    count: meals.length,
    known: macros.length,
    avg,
    mains: most(mains),
    repeats: most(times).filter(([, n]) => n > 1),
    minutes: meals.reduce((a, m) => a + m.r.t, 0) / Math.max(1, meals.length),
  };
}

/** The last 4 weeks, oldest first; the last one ends today. */
export function byWeek(meals: Planned[], now = Date.now()): { from: number; to: number; stats: Stats }[] {
  return [3, 2, 1, 0].map((w) => {
    const from = dayStart(now, w * 7 + 6), end = dayStart(now, w * 7 - 1);
    return { from, to: dayStart(now, w * 7), stats: summarize(meals.filter((m) => m.at >= from && m.at < end)) };
  });
}
