// Meal prep: one combined cooking plan for 1 to 3 dinners, and how to store them. No UI in here.
//
// The order is always the same, so it is easy to follow: chop everything, mix sauces, cut the raw
// meat, rice on, start the meal that takes longest, cook the others while it looks after itself, pack.
import { prepFact } from '../data/prep';
import { PREP_TRACKS, type Cut, type PrepText } from '../data/prepTracks';
import { countName, fmt, ing, qtyText, recipe } from './logic';
import type { PlanEntry, Prefs } from './types';
import { t as tr, unit } from '../i18n';

export type PrepMeal = { r: string; s: number };
export const MAX_PREP_MEALS = 3;
export const canPrep = (id: string) => !!PREP_TRACKS[id];

/** The meals of a plan that are cooked together: the first 3 that can be, not cooked yet. */
export const together = (plan: PlanEntry[]): PlanEntry[] => plan.filter((e) => !e.cooked && canPrep(e.r)).slice(0, MAX_PREP_MEALS);

export type ChopLine = { ing: string; q: number; uses: { r: string; cut: Cut; q: number }[] };
export type SetOut = { r: string; items: { ing: string; q: number; rinse: boolean }[] };
/** oven (outside cook) = time to switch the oven on, to that temperature. */
export type PlanStep =
  | { k: 'chop'; at: number; mins: number; lines: ChopLine[]; oven?: number }
  | { k: 'mix' | 'meat'; at: number; mins: number; r: string; oven?: number }
  | { k: 'rice'; at: number; mins: number; cups: number; oven?: number }
  /** rice = the pot is coming to a boil meanwhile; lid on and heat down at the end */
  | { k: 'setout'; at: number; mins: number; list: SetOut[]; rice: boolean; oven?: number }
  | { k: 'tidy'; at: number; mins: number; rice: true }
  /** only in long plans: the cooked rice goes in its boxes now, so it can cool */
  | { k: 'boxrice'; at: number; mins: number }
  /**
   * back = this meal was already started; ends = when its wait is over;
   * pack = it's finished long before the others, so box it up right away
   */
  | { k: 'cook'; at: number; mins: number; r: string; block: number; back: boolean; ends: number; oven: number; pack?: boolean };
export type PrepPlan = { steps: PlanStep[]; total: number; riceReady: number };

/** Minutes to cut one unit (one onion, one clove, one cup, one pound), for a home cook. */
const CHOP_MIN: Record<string, number> = {
  onion: 2, red_onion: 1, bell_pepper: 1.5, garlic: 0.5, ginger: 1, sweet_potato: 2.5, potato: 3, broccoli: 0.75, cauliflower: 0.75,
  carrot: 1.25, cabbage: 0.5, celery: 0.75, zucchini: 1.5, tomato: 1, eggplant: 2.5,
};
/** Browning a bigger batch takes longer; simmering doesn't. Tracks are written for 4 servings. */
const grow = (s: number) => (s <= 2 ? 0.8 : s <= 4 ? 1 : s <= 6 ? 1.25 : 1.45);
/** How late you may come back: a pot on low forgives, a tray in the oven doesn't. */
const SLACK_STOVE = 10, SLACK_OVEN = 0;
const RICE_ON = 3, BOIL = 5, OVEN_HEAT = 15;
/** Lid on and low, then resting off the heat. */
export const RICE_LOW = 15, RICE_REST = 5;
/** Cooked rice shouldn't stand around: official advice is to chill it within an hour or two. */
const RICE_MAX_OUT = 45;
/** A finished meal with this long still to go gets boxed up first. */
const PACK_NOW = 30;
/** Two more pans beside the rice are as many as one person can watch. */
const MAX_PANS = 3;

const amount = (m: PrepMeal, id: string) => ((recipe(m.r)?.i.find(([i]) => i === id)?.[1] || 0) * m.s) / 2;
const RINSED = new Set(['black_beans', 'kidney_beans', 'cannellini', 'chickpeas', 'lentils']);
const MEAT = new Set(['ground_turkey', 'ground_beef', 'lean_ground_beef', 'ground_pork', 'chicken_thigh', 'chicken_breast']);

/** What to have ready beside the stove for one meal: cans, spices, liquids. */
function setOut(m: PrepMeal): SetOut {
  const tr = PREP_TRACKS[m.r];
  const said = new Set(tr.blocks.flatMap((b) => b.steps.flatMap((x) => [...x[1].matchAll(/\{(\w+)[*}]/g)].map((k) => k[1]))));
  // What went into the sauce or on the raw meat has been used already.
  const early = [tr.mix, tr.meat].map((x) => x?.[1] || '').join(' ');
  const used = (id: string) => [...early.matchAll(/\{(\w+)(?:\*([\d.]+))?\}/g)].filter((k) => k[1] === id).reduce((a, k) => a + (k[2] ? Number(k[2]) : 1), 0);
  return {
    r: m.r,
    items: recipe(m.r)!.i
      .filter(([id]) => RINSED.has(id) || (said.has(id) && !MEAT.has(id) && id !== 'olive_oil'))
      .map(([id]) => ({ ing: id, q: amount(m, id) * Math.max(0, 1 - used(id)), rinse: RINSED.has(id) })),
  };
}

export function prepPlan(meals: PrepMeal[]): PrepPlan | null {
  if (!meals.length || meals.length > MAX_PREP_MEALS || meals.some((m) => !canPrep(m.r) || !recipe(m.r))) return null;
  const plan = build(meals, false);
  if (!plan || !plan.riceReady || plan.total - plan.riceReady <= RICE_MAX_OUT) return plan;
  // A long plan: the rice goes on after the first meal is started.
  const later = build(meals, true);
  return later && later.total - later.riceReady < plan.total - plan.riceReady ? later : plan;
}

type Job = { r: string; b: number; hands: number; wait: number; oven: number };

function build(meals: PrepMeal[], riceLater: boolean): PrepPlan | null {
  const steps: PlanStep[] = [];
  let t = 0;
  // Everything that gets chopped, one line per ingredient.
  const lines: ChopLine[] = [];
  let mins = 2;
  for (const m of meals) for (const [id, cut] of PREP_TRACKS[m.r].chop) {
    const q = amount(m, id);
    mins += q * (CHOP_MIN[id] || 1.5);
    const line = lines.find((l) => l.ing === id);
    if (line) { line.uses.push({ r: m.r, cut, q }); line.q += q; }
    else lines.push({ ing: id, q, uses: [{ r: m.r, cut, q }] });
  }
  steps.push({ k: 'chop', at: 0, mins: Math.round(mins), lines });
  t = Math.round(mins);
  for (const m of meals) if (PREP_TRACKS[m.r].mix) { steps.push({ k: 'mix', at: t, mins: 3, r: m.r }); t += 3; }
  // Raw meat after all the vegetables, so the board and knife are only dirty once.
  for (const m of meals) if (PREP_TRACKS[m.r].meat) {
    const d = Math.round(5 * grow(m.s));
    steps.push({ k: 'meat', at: t, mins: d, r: m.r });
    t += d;
  }
  const riceFor = meals.filter((m) => PREP_TRACKS[m.r].rice);
  const cups = riceFor.reduce((a, m) => a + amount(m, 'rice'), 0);
  const riceNow = riceFor.length > 0 && !riceLater;
  if (riceNow) { steps.push({ k: 'rice', at: t, mins: RICE_ON, cups }); t += RICE_ON; }
  const list = meals.map(setOut).filter((x) => x.items.length);
  if (list.length) steps.push({ k: 'setout', at: t, mins: BOIL, list, rice: riceNow });
  else if (riceNow) steps.push({ k: 'tidy', at: t, mins: BOIL, rice: true });
  if (list.length || riceNow) t += BOIL;

  const all: Job[][] = meals.map((m) => PREP_TRACKS[m.r].blocks.map((b, i) => ({ r: m.r, b: i, hands: Math.max(1, Math.round(b.hands * grow(m.s))), wait: b.wait || 0, oven: b.oven || 0 })));
  // Try every sensible order; keep the quickest one with the least jumping between pans.
  type S = { t: number; pos: number[]; ready: number[]; steps: PlanStep[]; jumps: number; rice: number };
  const cost = (x: S) => Math.max(x.t, x.rice, ...x.ready) + x.jumps * 2;
  let best: S | null = null, bestCost = Infinity;
  const go = (s: S) => {
    if (cost(s) >= bestCost) return;
    if (s.pos.every((p, i) => p === all[i].length)) { best = s; bestCost = cost(s); return; }
    all.forEach((js, i) => {
      const j = js[s.pos[i]];
      if (!j) return;
      const at = Math.max(s.t, s.ready[i], j.oven ? OVEN_HEAT : 0);
      const addRice = riceLater && riceFor.length > 0 && s.rice < 0;
      const end = at + j.hands;
      const free = addRice ? end + RICE_ON + BOIL : end;
      // Never leave another meal waiting longer than it can take.
      if (all.some((o, k) => k !== i && s.pos[k] > 0 && s.pos[k] < o.length && free > s.ready[k] + (o[s.pos[k] - 1].oven ? SLACK_OVEN : SLACK_STOVE))) return;
      // Big batches fill the whole oven, so one oven meal at a time.
      const roasting = (k: number) => k !== i && s.pos[k] > 0 && s.pos[k] < all[k].length && !!all[k][0].oven;
      if (j.oven && all.some((_, k) => roasting(k))) return;
      const pans = all.filter((o, k) => k !== i && !o[0].oven && s.pos[k] > 0 && s.pos[k] < o.length).length;
      if (!js[0].oven && pans + 1 + (s.rice > at || addRice ? 1 : 0) > MAX_PANS) return;
      const back = s.pos[i] > 0;
      const st: PlanStep[] = [...s.steps, { k: 'cook', at, mins: j.hands, r: j.r, block: j.b, back, ends: j.wait ? end + j.wait : 0, oven: j.oven }];
      if (addRice) st.push({ k: 'rice', at: end, mins: RICE_ON, cups }, { k: 'tidy', at: end + RICE_ON, mins: BOIL, rice: true });
      const pos = [...s.pos], ready = [...s.ready];
      pos[i]++; ready[i] = end + j.wait;
      go({ t: free, pos, ready, steps: st, jumps: s.jumps + (back ? 1 : 0), rice: addRice ? free + RICE_LOW + RICE_REST : s.rice });
    });
  };
  go({ t, pos: meals.map(() => 0), ready: meals.map(() => 0), steps: [], jumps: 0, rice: riceNow ? t + RICE_LOW + RICE_REST : -1 });
  const b = best as S | null;
  if (!b) return null;
  const total = Math.max(b.t, b.rice, ...b.ready), riceReady = Math.max(0, b.rice);
  const out: PlanStep[] = [...steps, ...b.steps].map((x) => (x.k === 'cook' && x.block === PREP_TRACKS[x.r].blocks.length - 1 && total - x.at - x.mins > PACK_NOW ? { ...x, pack: true } : x));
  // Switch the oven on in the last step that still leaves it time to heat.
  const roast = out.find((x) => x.k === 'cook' && x.oven);
  if (roast?.k === 'cook') {
    const on = [...steps].reverse().find((x) => x.at <= roast.at - OVEN_HEAT + 3) || steps[0];
    const i = out.indexOf(on);
    out[i] = { ...on, oven: roast.oven } as PlanStep;
  }
  // Rice that would stand too long goes in its boxes at the first quiet moment (never just before a tray is due).
  if (riceReady && total - riceReady > RICE_MAX_OUT) {
    const i = out.findIndex((x, k) => x.at >= riceReady && !(x.k === 'cook' && x.back && all.some((o) => o[0].r === x.r && o[0].oven)) && k > 0);
    if (i > 0) out.splice(i, 0, { k: 'boxrice', at: out[i].at, mins: 0 });
  }
  return { steps: out, total, riceReady };
}

/** Packing the boxes takes a while too; it's part of the time we show. */
export const PACK_MIN = 10;
/** The time shown before starting, to the nearest 5 minutes. */
export const planMinutes = (p: PrepPlan) => Math.round((p.total + PACK_MIN) / 5) * 5;

/* ---------- Text ---------- */

/** "4 onions", "900 g chicken thighs", "2 tbsp olive oil". */
export function amountText(id: string, q: number, units: Prefs['units']): string {
  const g = ing(id);
  if (!g) return id;
  // 3 teaspoons make a tablespoon: "2 tbsp" is easier to measure than "6 tsp".
  if (g.unit === 'tsp' && q >= 3 && Math.abs(q / 3 - Math.round(q / 3)) < 0.01) return `${Math.round(q / 3)} ${unit('tbsp')} ${countName(g, q)}`;
  // And 8 tablespoons are half a cup.
  if (g.unit === 'tbsp' && q >= 8 && q % 4 < 0.01) return `${fmt(q / 16)} ${unit(q > 16 ? 'cups' : 'cup')} ${countName(g, q)}`;
  return `${qtyText(g, q, units)} ${countName(g, q).replace(/,.*$/, '').replace(/\s*\(.*\)$/, '')}`;
}

/** Fills the amounts into a step, for the servings being cooked. */
export function fillText(text: string, m: PrepMeal, units: Prefs['units']): string {
  return text
    .replace('{fridge}', tr('Keep it in the fridge until you need it. Wash your hands, board and knife.'))
    .replace(/\{=([\d.]+) (\w+)\}/g, (_, n: string, u: string) => {
      const x = (Number(n) * m.s) / 2;
      if (u === 'tbsp' && x >= 8 && x % 4 < 0.01) return `${fmt(x / 16)} ${unit(x > 16 ? 'cups' : 'cup')}`;
      if (u === 'tsp' && x >= 3 && x % 3 < 0.01) return `${fmt(x / 3)} ${unit('tbsp')}`;
      return `${fmt(x)} ${unit(u === 'cup' && x > 1.01 ? 'cups' : u)}`;
    })
    .replace(/\{(\w+)(?:\*([\d.]+))?\}/g, (_, id: string, k?: string) => amountText(id, amount(m, id) * (k ? Number(k) : 1), units));
}

/** The screens of one cooking block. */
export const blockSteps = (r: string, block: number): PrepText[] => PREP_TRACKS[r].blocks[block].steps;

/* ---------- Servings and boxes ---------- */

export const PREP_DAYS = [2, 3, 4, 5];

/**
 * Shares the boxes over the meals: one box per person a day. In twos, because recipes are
 * written for 2 (no half cans or half onions). The ones that keep longest get the extra.
 */
export function shareServings(ids: string[], people: number, days: number): number[] {
  if (!ids.length) return [];
  const out = ids.map(() => 2);
  let left = Math.ceil((people * days) / 2) - ids.length;
  const keep = (i: number) => { const f = prepFact(ids[i])!; return f.days + (f.freeze ? 5 : 0); };
  while (left > 0) {
    const i = ids.map((_, k) => k).filter((k) => out[k] < PREP_TRACKS[ids[k]].max).sort((a, b) => out[a] - out[b] || keep(b) - keep(a))[0];
    if (i === undefined) break;
    out[i] += 2;
    left--;
  }
  return out;
}

/** The plan with servings set for the days wanted. Meals not cooked together keep their own. */
export function balance(plan: PlanEntry[], people: number, days: number): PlanEntry[] {
  const mine = together(plan);
  const n = shareServings(mine.map((e) => e.r), people, days);
  if (mine.every((e, i) => e.s === n[i])) return plan;
  return plan.map((e) => { const i = mine.indexOf(e); return i < 0 ? e : { ...e, s: n[i] }; });
}

/**
 * fridge: boxes that get eaten within their fridge days. freezer: boxes to freeze.
 * spare: boxes that would go past their fridge days and don't freeze well.
 */
export type Boxes = { r: string; fridge: number; freezer: number; spare: number };
/** How many boxes go in the fridge and how many in the freezer: one box per person a day, from the day after cooking. */
export function boxPlan(meals: PrepMeal[], people: number): Boxes[] {
  const left = meals.map((m) => ({ s: m.s, f: prepFact(m.r)! }));
  const fridge = meals.map(() => 0);
  // From the last day back: the late days go to meals that keep that long, first the ones that can't be frozen.
  for (let day = 4; day >= 1; day--) {
    for (let n = Math.max(1, people); n > 0;) {
      const i = left.map((_, k) => k).filter((k) => left[k].s > 0 && day <= left[k].f.days)
        .sort((a, b) => Number(!!left[a].f.freeze) - Number(!!left[b].f.freeze) || left[b].f.days - left[a].f.days || left[b].s - left[a].s)[0];
      if (i === undefined) break;
      const take = Math.min(n, left[i].s);
      left[i].s -= take; n -= take; fridge[i] += take;
    }
  }
  return meals.map((m, i) => ({ r: m.r, fridge: fridge[i], freezer: left[i].f.freeze ? left[i].s : 0, spare: left[i].f.freeze ? 0 : left[i].s }));
}
