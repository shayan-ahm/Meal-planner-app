// One combined cooking plan for 1 to 3 prep-friendly meals. No UI in here.
// The order is always the same, so it is easy to follow: chop everything, rice on, start the
// meal that takes longest, cook the others while it looks after itself, then pack.
import { prepFact } from '../data/prep';
import { PREP_TRACKS, type Cut } from '../data/prepTracks';
import { recipe } from './logic';

export type PrepMeal = { r: string; s: number };
export const MAX_PREP_MEALS = 3;
export const canPrep = (id: string) => !!PREP_TRACKS[id];

export type ChopLine = { ing: string; uses: { r: string; cut: Cut; q: number }[] };
export type PlanStep =
  | { k: 'rice'; at: number; servings: number; ready: number }
  | { k: 'chop'; at: number; mins: number; lines: ChopLine[]; oven: number }
  | { k: 'meat'; at: number; mins: number; r: string; steps: number[] }
  /** back = this meal was already started; ends = when its wait is over */
  | { k: 'cook'; at: number; mins: number; r: string; steps: number[]; block: number; back: boolean; ends: number; oven: number }
  | { k: 'wait'; at: number; mins: number; r: string };
export type PrepPlan = { steps: PlanStep[]; total: number; separate: number };

/** A bigger pan takes longer to brown and chop, though simmering takes the same time. */
const grow = (s: number) => (s <= 2 ? 1 : s <= 4 ? 1.25 : 1.5);
/** How late you may come back: a stew forgives, a tray in the oven doesn't. */
const SLACK_STOVE = 10, SLACK_OVEN = 0;
const RICE_HANDS = 3, RICE_WAIT = 25, OVEN_HEAT = 15;
/** Official advice is to chill cooked rice within an hour. */
const RICE_MAX_OUT = 60;
/** Rice uses one ring; two more pans are as many as one person can watch. */
const MAX_PANS = 3;

type Job = { r: string; b: number; hands: number; wait: number; oven: number; left: number };

export function prepPlan(meals: PrepMeal[]): PrepPlan | null {
  const plan = build(meals, false);
  const rice = plan?.steps.find((x) => x.k === 'rice');
  // Cooked rice shouldn't sit out: with a long plan it goes on after the first meal is started.
  if (plan && rice?.k === 'rice' && plan.total - rice.ready > RICE_MAX_OUT) return build(meals, true) || plan;
  return plan;
}

function build(meals: PrepMeal[], riceLater: boolean): PrepPlan | null {
  if (!meals.length || meals.length > MAX_PREP_MEALS || meals.some((m) => !canPrep(m.r) || !recipe(m.r))) return null;
  const steps: PlanStep[] = [];
  let t = 0;
  const riceFor = meals.filter((m) => PREP_TRACKS[m.r].rice);
  // Everything that gets chopped, one line per ingredient.
  const lines: ChopLine[] = [];
  for (const m of meals) for (const [ing, cut] of PREP_TRACKS[m.r].chop) {
    const q = ((recipe(m.r)!.i.find(([i]) => i === ing)?.[1] || 0) * m.s) / 2;
    const line = lines.find((l) => l.ing === ing);
    if (line) line.uses.push({ r: m.r, cut, q });
    else lines.push({ ing, uses: [{ r: m.r, cut, q }] });
  }
  const chopMins = Math.round(meals.reduce((a, m) => a + PREP_TRACKS[m.r].chop.reduce((b, [, cut]) => b + (cut === 'rinse' ? 0.5 : 1.75), 0) * grow(m.s), 0));
  const ovenAt = Math.max(0, ...meals.map((m) => PREP_TRACKS[m.r].blocks[0].oven || 0));
  const heatStart = t;
  if (chopMins) steps.push({ k: 'chop', at: t, mins: chopMins, lines, oven: ovenAt });
  t += chopMins;
  // Raw meat last, so the board and knife are only dirty once.
  for (const m of meals) {
    const cut = PREP_TRACKS[m.r].meat;
    if (!cut) continue;
    const mins = Math.round(4 * grow(m.s));
    steps.push({ k: 'meat', at: t, mins, r: m.r, steps: cut });
    t += mins;
  }
  // Rice goes on after the chopping, so it doesn't sit warm for long before it's packed.
  const riceStep = (at: number): PlanStep => ({ k: 'rice', at, servings: riceFor.reduce((a, m) => a + m.s, 0), ready: at + RICE_HANDS + RICE_WAIT });
  let riceAt = -1;
  if (riceFor.length && !riceLater) {
    riceAt = t;
    steps.push(riceStep(t));
    t += RICE_HANDS;
  }
  const jobs = (m: PrepMeal): Job[] => {
    const bs = PREP_TRACKS[m.r].blocks.map((b, i) => ({ r: m.r, b: i, hands: Math.round(b.hands * grow(m.s)), wait: b.wait || 0, oven: b.oven || 0, left: 0 }));
    let sum = 0;
    for (let i = bs.length - 1; i >= 0; i--) { sum += bs[i].hands + bs[i].wait; bs[i].left = sum; }
    return bs;
  };
  // Try every sensible order and keep the quickest one with the least jumping between pans.
  type S = { t: number; pos: number[]; ready: number[]; steps: PlanStep[]; jumps: number; rice: number };
  const riceOff = (x: S) => (x.rice < 0 ? 0 : x.rice + RICE_HANDS + RICE_WAIT);
  const all = meals.map(jobs);
  let best: S | null = null, bestCost = Infinity;
  const go = (s: S) => {
    const cost = (x: S) => Math.max(x.t, riceOff(x), ...x.ready) + x.jumps * 2;
    if (cost(s) >= bestCost) return;
    if (s.pos.every((p, i) => p === all[i].length)) { best = s; bestCost = cost(s); return; }
    all.forEach((js, i) => {
      const j = js[s.pos[i]];
      if (!j) return;
      const ovenReady = j.oven && s.pos[i] === 0 ? heatStart + OVEN_HEAT : 0;
      const at = Math.max(s.t, s.ready[i], ovenReady);
      const end = at + j.hands;
      // Never leave another meal waiting longer than it can take.
      const late = all.some((o, k) => {
        if (k === i || s.pos[k] === 0) return false;
        const prev = o[s.pos[k] - 1];
        if (!prev.wait) return false;
        const done = s.pos[k] >= o.length;
        return !done && end > s.ready[k] + (prev.oven ? SLACK_OVEN : SLACK_STOVE)
          || (done && prev.oven > 0 && s.ready[k] > at && s.ready[k] < end - 2);
      });
      if (late) return;
      // One oven temperature at a time, and not too many pans at once.
      if (j.oven && all.some((o, k) => k !== i && s.pos[k] > 0 && o[s.pos[k] - 1].oven && o[s.pos[k] - 1].oven !== j.oven && s.ready[k] > at)) return;
      // Once its last block is done a meal gives its pan back when the wait ends.
      const busy = all.filter((o, k) => k !== i && s.pos[k] > 0 && !o[s.pos[k] - 1].oven && (s.pos[k] < o.length || s.ready[k] > at)).length;
      if (!j.oven && busy + 1 + (riceOff(s) > at || (riceLater && s.rice < 0) ? 1 : 0) > MAX_PANS) return;
      const ends = end + j.wait;
      const back = s.pos[i] > 0;
      const st = [...s.steps];
      if (at > s.t) st.push({ k: 'wait', at: s.t, mins: at - s.t, r: meals[i].r });
      st.push({ k: 'cook', at, mins: j.hands, r: j.r, steps: PREP_TRACKS[j.r].blocks[j.b].steps, block: j.b, back, ends: j.wait ? ends : 0, oven: j.oven });
      const pos = [...s.pos], ready = [...s.ready];
      pos[i]++; ready[i] = ends;
      const riceNow = riceLater && s.rice < 0;
      if (riceNow) st.push(riceStep(end));
      go({ t: riceNow ? end + RICE_HANDS : end, pos, ready, steps: st, jumps: s.jumps + (back ? 1 : 0), rice: riceNow ? end : s.rice });
    });
  };
  go({ t, pos: meals.map(() => 0), ready: meals.map(() => 0), steps: [], jumps: 0, rice: riceAt });
  const b = best as S | null;
  if (!b) return null;
  steps.push(...b.steps);
  const total = Math.max(b.t, riceOff(b), ...b.ready);
  if (total > b.t) {
    const last = meals[b.ready.indexOf(Math.max(...b.ready))]?.r || meals[0].r;
    steps.push({ k: 'wait', at: b.t, mins: total - b.t, r: last });
  }
  // What the same meals take one by one, for comparison.
  const separate = meals.reduce((a, m) => {
    const tr = PREP_TRACKS[m.r], g = grow(m.s);
    const prep = Math.round(tr.chop.reduce((x, [, c]) => x + (c === 'rinse' ? 0.5 : 1.75), 0) * g) + (tr.meat ? Math.round(4 * g) : 0);
    const cook = jobs(m)[0].left;
    const start = tr.blocks[0].oven ? Math.max(prep, OVEN_HEAT) : prep;
    return a + (tr.rice ? Math.max(RICE_HANDS + start + cook, RICE_HANDS + RICE_WAIT) : start + cook);
  }, 0);
  return { steps, total, separate };
}

export type Box = { r: string; day: number; freeze: boolean };
/**
 * Which box to eat when. One box per person a day, starting the day after cooking.
 * Whatever keeps shortest goes first; anything past its fridge days goes in the freezer.
 */
export function boxPlan(meals: PrepMeal[], people: number): { r: string; fridge: number; freezer: number; days: number; freeze: number }[] {
  const left = meals.map((m) => ({ ...m, f: prepFact(m.r)! }));
  const out = meals.map((m) => ({ r: m.r, fridge: 0, freezer: 0, days: prepFact(m.r)!.days, freeze: prepFact(m.r)!.freeze }));
  let day = 1, last = -1;
  while (left.some((x) => x.s > 0)) {
    let n = Math.min(people, left.reduce((a, x) => a + Math.max(0, x.s), 0));
    while (n > 0) {
      // Meals that can't be frozen use the fridge days first; otherwise take turns.
      const c = left.map((x, i) => ({ x, i })).filter(({ x }) => x.s > 0 && day <= x.f.days)
        .sort((a, b) => Number(!!a.x.f.freeze) - Number(!!b.x.f.freeze) || Number(a.i === last) - Number(b.i === last) || a.x.f.days - b.x.f.days)[0]
        || left.map((x, i) => ({ x, i })).filter(({ x }) => x.s > 0)[0];
      const take = Math.min(n, c.x.s);
      if (day <= c.x.f.days) out[c.i].fridge += take; else out[c.i].freezer += take;
      c.x.s -= take; n -= take; last = c.i;
    }
    day++;
  }
  return out;
}
