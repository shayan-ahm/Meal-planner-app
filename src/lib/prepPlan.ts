// Meal prep: one combined cooking plan for 1 to 4 dinners, and how to store them. No UI in here.
//
// The order is always the same, so it is easy to follow: chop everything, mix sauces, cut the raw
// meat, rice on, start the meal that takes longest, cook the others while it looks after itself, pack.
import { prepFact } from '../data/prep';
import { PREP_TRACKS, type Cut, type PrepText } from '../data/prepTracks';
import { countName, fmt, ing, qtyText, recipe } from './logic';
import type { PlanEntry, Prefs } from './types';
import { t as tr, unit } from '../i18n';

export type PrepMeal = { r: string; s: number };
/** The most dinners in one session (the person chose 4). */
export const MAX_PREP_MEALS = 4;
/** A kitchen has about 4 burners and one oven, so no more than this on the go at once: 4 dinners usually cook in two rounds. */
const MAX_ROUND = 3;
export const canPrep = (id: string) => !!PREP_TRACKS[id];

/**
 * Meal prep cooks what's on My meals. `cook` = the first 4 that work in one session, with their servings.
 * The others are left for their own Cook button, each with the reason.
 */
export function sortMeals(plan: PlanEntry[]) {
  const cook: PrepMeal[] = [], fresh: string[] = [], big: string[] = [], extra: string[] = [];
  for (const e of plan) {
    if (e.cooked || !recipe(e.r)) continue;
    if (!canPrep(e.r)) fresh.push(e.r);
    else if (e.s > PREP_TRACKS[e.r].max) big.push(e.r);
    else if (cook.length === MAX_PREP_MEALS) extra.push(e.r);
    else cook.push({ r: e.r, s: e.s });
  }
  // Fewer servings wouldn't get it in when the session is full already.
  return cook.length === MAX_PREP_MEALS ? { cook, fresh, big: [], extra: [...big, ...extra] } : { cook, fresh, big, extra };
}

export type ChopLine = { ing: string; q: number; uses: { r: string; cut: Cut; q: number }[] };
export type SetOut = { r: string; items: { ing: string; q: number; rinse: boolean }[] };
/** heat = time to switch the oven on, to that temperature, on that screen of the step. */
export type PlanStep = { heat?: number; heatPage?: number } & (
  | { k: 'chop'; at: number; mins: number; lines: ChopLine[] }
  | { k: 'mix' | 'meat'; at: number; mins: number; r: string }
  | { k: 'rice'; at: number; mins: number; cups: number; of: string[] }
  /** rice = the pot is coming to a boil meanwhile; lid on and heat down at the end */
  | { k: 'setout'; at: number; mins: number; list: SetOut[]; rice: boolean }
  | { k: 'tidy'; at: number; mins: number; rice: true }
  /** only in long plans: the cooked rice goes in its boxes now, so it can cool */
  | { k: 'boxrice'; at: number; mins: number; of: string[] }
  /** between two rounds: the first dinners go in their boxes, and the pans get washed */
  | { k: 'box'; at: number; mins: number; of: string[] }
  /**
   * back = this meal was already started; ends = when its wait is over;
   * pack = it's finished long before the others, so box it up right away;
   * next = its dish has just left the oven: 0 = turn the oven off, else the temperature the next meal needs
   */
  | { k: 'cook'; at: number; mins: number; r: string; block: number; back: boolean; ends: number; oven: number; pack?: boolean; next?: number });
/** Dinners that cook side by side. riceReady = when their rice is done, 0 = no rice. */
export type Round = { of: string[]; from: number; to: number; riceReady: number };
export type PrepPlan = { steps: PlanStep[]; total: number; rounds: Round[] };

/** Minutes to cut one unit (one onion, one clove, one cup, one pound), for a home cook. */
const CHOP_MIN: Record<string, number> = {
  onion: 2, red_onion: 1, bell_pepper: 1.5, garlic: 0.5, ginger: 1, sweet_potato: 2.5, potato: 3, broccoli: 0.75, cauliflower: 0.75,
  carrot: 1.25, cabbage: 0.5, celery: 0.75, zucchini: 1.5, tomato: 1, eggplant: 2.5, cucumber: 1.5, mushrooms: 0.4, green_onion: 2,
  parsley: 3, cilantro: 3, dill: 3, mint: 3, kale: 1, green_beans: 1, sun_dried_tomatoes: 4, olives: 4, pistachios: 0.5, lemongrass: 1.5,
};
/** Browning a bigger batch takes longer; simmering doesn't. Tracks are written for 4 servings. */
const grow = (s: number) => (s <= 2 ? 0.8 : s <= 4 ? 1 : s <= 6 ? 1.25 : 1.45);
/** How late you may come back: a pot on low forgives. A tray in the oven and boiling pasta don't. */
const SLACK_STOVE = 10;
const RICE_ON = 3, BOIL = 5, OVEN_HEAT = 15;
/** The oven stays on if it's needed again this soon. */
const OVEN_KEEP = 25;
/** Boxing up the first round and washing its pans. */
const BOX_MIN = 15;
/** Lid on and low, then resting off the heat. */
export const RICE_LOW = 15, RICE_REST = 5;
/** Cooked rice shouldn't stand around: official advice is to chill it within an hour or two. */
const RICE_MAX_OUT = 45;
/** A finished meal with this long still to go gets boxed up first. */
const PACK_NOW = 30;
/** Two more pans beside the rice are as many as one person can watch. */
const MAX_PANS = 3;

const amount = (m: PrepMeal, id: string) => ((recipe(m.r)?.i.find(([i]) => i === id)?.[1] || 0) * m.s) / 2;
const RINSED = new Set(['black_beans', 'kidney_beans', 'cannellini', 'chickpeas', 'lentils', 'green_lentils', 'quinoa']);
const MEAT = new Set(['ground_turkey', 'ground_beef', 'lean_ground_beef', 'ground_pork', 'chicken_thigh', 'chicken_breast',
  'pork_tenderloin', 'pork_chops', 'stew_beef', 'lamb_shoulder', 'steak', 'chicken_sausage', 'bacon']);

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
  const first = getReady(meals);
  const t0 = first.reduce((a, x) => a + x.mins, 0);
  // Salads need no pan or oven, so they fit into any round.
  const fits = (g: PrepMeal[]) => g.filter((m) => PREP_TRACKS[m.r].in !== 'bowl').length <= MAX_ROUND;
  let rounds: Cooked[] | null = null, best = Infinity;
  if (fits(meals)) {
    const one = cookRound(meals, OVEN_HEAT - t0);
    if (one) { rounds = [one]; best = one.total; }
  }
  // 4 dinners: every way to split them in two, and the quickest one wins.
  if (meals.length > MAX_ROUND) {
    for (let mask = 1; mask < 1 << (meals.length - 1); mask++) {
      const a = meals.filter((_, i) => mask & (1 << i)), b = meals.filter((_, i) => !(mask & (1 << i)));
      if (a.length > MAX_ROUND || b.length > MAX_ROUND) continue;
      const x = cookRound(a, OVEN_HEAT - t0), y = cookRound(b, OVEN_HEAT - t0);
      if (!x || !y || x.total + BOX_MIN + y.total >= best) continue;
      best = x.total + BOX_MIN + y.total;
      // The longest round first, while you're fresh.
      rounds = x.total >= y.total ? [x, y] : [y, x];
    }
  }
  if (!rounds) return null;
  const steps: PlanStep[] = [...first];
  const out: Round[] = [];
  let t = t0;
  rounds.forEach((c, i) => {
    if (i) { steps.push({ k: 'box', at: t, mins: BOX_MIN, of: rounds![i - 1].of }); t += BOX_MIN; }
    const from = t;
    steps.push(...c.steps.map((x) => ({ ...x, at: x.at + from, ...(x.k === 'cook' && x.ends ? { ends: x.ends + from } : {}) })));
    out.push({ of: c.of, from, to: from + c.total, riceReady: c.riceReady ? c.riceReady + from : 0 });
    t += c.total;
  });
  return { steps: withOven(steps), total: t, rounds: out };
}

/** Everything that gets chopped, mixed or cut first, for all dinners at once. */
function getReady(meals: PrepMeal[]): PlanStep[] {
  const steps: PlanStep[] = [];
  let t = 0;
  // One line per ingredient.
  const lines: ChopLine[] = [];
  let mins = 2;
  for (const m of meals) for (const [id, cut] of PREP_TRACKS[m.r].chop) {
    const q = amount(m, id);
    mins += q * (CHOP_MIN[id] || 1.5);
    const line = lines.find((l) => l.ing === id);
    if (line) { line.uses.push({ r: m.r, cut, q }); line.q += q; }
    else lines.push({ ing: id, q, uses: [{ r: m.r, cut, q }] });
  }
  if (lines.length) { steps.push({ k: 'chop', at: 0, mins: Math.round(mins), lines }); t = Math.round(mins); }
  for (const m of meals) if (PREP_TRACKS[m.r].mix) {
    const { prep, meat } = PREP_TRACKS[m.r];
    const d = prep && !meat ? Math.round(prep * grow(m.s)) : 3;
    steps.push({ k: 'mix', at: t, mins: d, r: m.r });
    t += d;
  }
  // Raw meat after all the vegetables, so the board and knife are only dirty once.
  for (const m of meals) if (PREP_TRACKS[m.r].meat) {
    const d = Math.round((PREP_TRACKS[m.r].prep || 5) * grow(m.s));
    steps.push({ k: 'meat', at: t, mins: d, r: m.r });
    t += d;
  }
  return steps;
}

/** Says when to switch the oven on, and what to do with it when a dish comes out. */
function withOven(steps: PlanStep[]): PlanStep[] {
  const out = [...steps];
  const heatFor = (roast: PlanStep & { k: 'cook' }) => {
    const i = Math.max(0, out.findLastIndex((x) => x.at <= roast.at - OVEN_HEAT + 3));
    // A long step has several screens: say it on the one that is about 15 minutes ahead.
    const x = out[i], n = x.k === 'cook' ? PREP_TRACKS[x.r].blocks[x.block].steps.length : 1;
    const page = Math.max(0, Math.min(n - 1, Math.floor(((roast.at - OVEN_HEAT - x.at) / Math.max(1, x.mins)) * n)));
    out[i] = { ...x, heat: roast.oven, heatPage: page };
  };
  const roasts = steps.filter((x) => x.k === 'cook').filter((x) => x.oven);
  if (roasts.length) heatFor(roasts[0]);
  steps.forEach((x, i) => {
    // The last dish of a meal leaves the oven.
    if (x.k !== 'cook' || x.block === 0 || !PREP_TRACKS[x.r].blocks[x.block - 1].oven || x.oven) return;
    const n = roasts.find((y) => steps.indexOf(y) > i);
    const soon = !!n && n.at - x.at - x.mins <= OVEN_KEEP;
    out[i] = { ...out[i], next: soon ? n!.oven : 0 } as PlanStep;
    if (n && !soon) heatFor(n);
  });
  return out;
}

type Cooked = { of: string[]; steps: PlanStep[]; total: number; riceReady: number };

/** Up to 3 dinners side by side (plus salads). ovenFrom = minutes before the oven can be hot. */
function cookRound(meals: PrepMeal[], ovenFrom: number): Cooked | null {
  // Rice first is quickest. In a long plan it would stand around too long, or be ready long before the meal
  // it goes with, so then it goes on after a later step.
  const off = (p: Cooked) => {
    if (!p.riceReady) return 0;
    const need = Math.max(...p.steps.map((x) => (x.k === 'cook' && PREP_TRACKS[x.r].rice ? x.at + x.mins : 0)));
    return p.riceReady > need ? Math.max(0, p.riceReady - need - 20) : Math.max(0, need - p.riceReady - RICE_MAX_OUT);
  };
  const blocks = meals.reduce((a, m) => a + PREP_TRACKS[m.r].blocks.length, 0);
  let best = build(meals, 0, ovenFrom);
  for (let after = 1; after < blocks && best && off(best) > 0; after++) {
    const p = build(meals, after, ovenFrom);
    if (p && off(p) < off(best) && p.total <= best.total + 10) best = p;
  }
  return best;
}

/** pans = busy on the stove while you work on it; waitPans = while it looks after itself; slack = how late you may come back */
type Job = { r: string; b: number; hands: number; wait: number; oven: number; pans: number; waitPans: number; slack: number };

function jobs(m: PrepMeal): Job[] {
  const tr = PREP_TRACKS[m.r];
  const usual = tr.pans ?? (tr.in === 'pot' || tr.in === 'pan' ? 1 : 0);
  return tr.blocks.map((b, i) => {
    const pans = b.pans ?? usual;
    return {
      r: m.r, b: i, hands: Math.max(1, Math.round(b.hands * grow(m.s))), wait: b.wait || 0, oven: b.oven || 0,
      pans, waitPans: b.waitPans ?? (b.oven ? 0 : pans), slack: b.oven || b.due ? 0 : SLACK_STOVE,
    };
  });
}

/** riceAfter = the cooking step after which the rice goes on; 0 = before all of them. */
function build(meals: PrepMeal[], riceAfter: number, ovenFrom: number): Cooked | null {
  const steps: PlanStep[] = [];
  let t = 0;
  const riceFor = meals.filter((m) => PREP_TRACKS[m.r].rice);
  const of = riceFor.map((m) => m.r);
  const cups = riceFor.reduce((a, m) => a + amount(m, 'rice'), 0);
  const riceNow = riceFor.length > 0 && !riceAfter;
  if (riceNow) { steps.push({ k: 'rice', at: t, mins: RICE_ON, cups, of }); t += RICE_ON; }
  const list = meals.map(setOut).filter((x) => x.items.length);
  if (list.length) steps.push({ k: 'setout', at: t, mins: BOIL, list, rice: riceNow });
  else if (riceNow) steps.push({ k: 'tidy', at: t, mins: BOIL, rice: true });
  if (list.length || riceNow) t += BOIL;

  const all = meals.map(jobs);
  const ovens = all.map((o) => ({ first: o.findIndex((j) => j.oven), last: o.reduce((a, j, i) => (j.oven ? i : a), -1) }));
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
      const at = Math.max(s.t, s.ready[i], j.oven ? ovenFrom : 0);
      const addRice = riceFor.length > 0 && s.rice < 0 && s.pos.reduce((a, p) => a + p, 1) === riceAfter;
      const end = at + j.hands;
      const free = addRice ? end + RICE_ON + BOIL : end;
      // Never leave a meal waiting longer than it can take.
      if (free > end + j.wait + j.slack && s.pos[i] + 1 < js.length) return;
      if (all.some((o, k) => k !== i && s.pos[k] > 0 && s.pos[k] < o.length && free > s.ready[k] + o[s.pos[k] - 1].slack)) return;
      // Big batches fill the whole oven, so one oven meal at a time.
      const roasting = (k: number) => k !== i && ovens[k].first >= 0 && s.pos[k] > ovens[k].first && s.pos[k] <= ovens[k].last + 1 && s.pos[k] < all[k].length;
      if (j.oven && all.some((_, k) => roasting(k))) return;
      const pans = all.reduce((a, o, k) => a + (k !== i && s.pos[k] > 0 && s.pos[k] < o.length ? o[s.pos[k] - 1].waitPans : 0), 0);
      if (j.pans && pans + j.pans + (s.rice > at || addRice ? 1 : 0) > MAX_PANS) return;
      if (addRice && pans + (j.b + 1 < js.length ? j.waitPans : 0) + 1 > MAX_PANS) return;
      const back = s.pos[i] > 0;
      const st: PlanStep[] = [...s.steps, { k: 'cook', at, mins: j.hands, r: j.r, block: j.b, back, ends: j.wait ? end + j.wait : 0, oven: j.oven }];
      if (addRice) st.push({ k: 'rice', at: end, mins: RICE_ON, cups, of }, { k: 'tidy', at: end + RICE_ON, mins: BOIL, rice: true });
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
  // Rice that would stand too long goes in its boxes at the first quiet moment (never just before a tray is due).
  const packed = Math.max(0, ...out.map((x) => (x.k === 'cook' && PREP_TRACKS[x.r].rice && x.block === PREP_TRACKS[x.r].blocks.length - 1 ? (x.pack ? x.at + x.mins : total) : 0)));
  if (riceReady && packed - riceReady > RICE_MAX_OUT) {
    const i = out.findIndex((x, k) => x.at >= riceReady && !(x.k === 'cook' && x.back && !all.find((o) => o[0].r === x.r)![x.block - 1].slack) && k > 0);
    if (i > 0) out.splice(i, 0, { k: 'boxrice', at: out[i].at, mins: 0, of });
  }
  return { of: meals.map((m) => m.r), steps: out, total, riceReady };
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
  if (g.unit === 'tsp' && q > 2.98 && Math.abs(q / 3 - Math.round(q / 3)) < 0.01) return `${Math.round(q / 3)} ${unit('tbsp')} ${countName(g, q)}`;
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

/* ---------- Boxes ---------- */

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
