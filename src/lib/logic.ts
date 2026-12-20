// Recipe facts, preference filtering, grocery list maths and cooking helpers.
// Ported from the Forkcast prototype. Pure functions: no React, no storage.
import { ADDED_SUGAR, FIBER_SUGAR } from '../data/fiber';
import {
  ABOUT, AISLES, AVOID_KEYWORDS, AVOID_TAGS, DIET_TAGS, INGREDIENTS, META,
  NUTRITION, PROTEINS, RECIPES, SUBS,
} from '../data/recipes';
import type { AppState, Ingredient, PlanEntry, Portion, Prefs, Recipe, Targets, Variety } from './types';

export const ing = (id: string): Ingredient | null => {
  const a = INGREDIENTS[id];
  return a ? { id, name: a[0], unit: a[1], pack: a[2], aisle: a[4], staple: !!a[5] } : null;
};

const BY_ID = new Map(RECIPES.map((r) => [r.id, r]));
export const recipe = (id: string) => BY_ID.get(id);

export type Macro = { kcal: number; prot: number; carb: number; fat: number; fib: number; sug: number; added: number };
export type Info = {
  avoids: Set<string>;
  veg: boolean;
  vegan: boolean;
  pesc: boolean;
  hp: boolean;
  loC: boolean;
  loF: boolean;
  loCal: boolean;
  keto: boolean;
  macro: Macro | null;
  labels: string[];
  protein: string;
  type: 'Breakfast' | 'Meal' | 'Snack';
  meals: string[];
  eq: string[];
  cui: string;
  about: string;
  tip: string;
};

const TYPE: Record<string, Info['type']> = { B: 'Breakfast', L: 'Meal', D: 'Meal', S: 'Snack' };
const MEAL_NAME: Record<string, string> = { B: 'Breakfast', L: 'Lunch', D: 'Dinner', S: 'Snack' };

const cache = new Map<string, Info>();
export function info(r: Recipe): Info {
  const hit = cache.get(r.id);
  if (hit) return hit;
  const md = META[r.id] || {};
  const tags = new Set<string>();
  const names: string[] = [];
  const avoids = new Set<string>();
  for (const [id] of r.i) {
    const g = ing(id);
    names.push((g ? g.name : id).toLowerCase());
    if (DIET_TAGS[id]) tags.add(DIET_TAGS[id]);
    if (AVOID_TAGS[id]) AVOID_TAGS[id].forEach((t) => avoids.add(t));
  }
  if (md.spicy) avoids.add('spicy');
  const veg = !tags.has('meat') && !tags.has('fish');
  const vegan = veg && !tags.has('dairy') && !tags.has('egg') && !tags.has('honey');
  const pesc = !tags.has('meat') && tags.has('fish');
  const gf = !tags.has('gluten') && !avoids.has('gluten');
  const df = !tags.has('dairy');
  const labels: string[] = [];
  if (vegan) labels.push('Vegan');
  else if (veg) labels.push('Vegetarian');
  else if (pesc) labels.push('Pescatarian');
  if (gf) labels.push('Gluten-free');
  if (df) labels.push('Dairy-free');

  let protein = 'Veggie-packed';
  for (const [lab, rx] of PROTEINS) if (names.some((n) => rx.test(n))) { protein = lab; break; }

  const nu = [0, 0, 0, 0, 0, 0, 0];
  let known = 0;
  for (const [id, q] of r.i) {
    const n = NUTRITION[id];
    if (n) { known++; for (let k = 0; k < 4; k++) nu[k] += (n[k] * q) / 2; }
    const fs = FIBER_SUGAR[id];
    if (fs) { nu[4] += (fs[0] * q) / 2; nu[5] += (fs[1] * q) / 2; }
    if (ADDED_SUGAR[id]) nu[6] += (ADDED_SUGAR[id] * q) / 2;
  }
  const macro = known >= Math.max(1, r.i.length * 0.6)
    ? { kcal: Math.round(nu[0] / 10) * 10, prot: Math.round(nu[1]), carb: Math.round(nu[2]), fat: Math.round(nu[3]), fib: Math.round(nu[4]), sug: Math.round(nu[5]), added: Math.round(nu[6]) }
    : null;
  // Labels use share of calories so a small snack can't pass as "high protein" or "low carb".
  const share = (g: number, kcalPerG: number) => (macro && macro.kcal ? (g * kcalPerG) / macro.kcal : 0);
  const hp = !!macro && macro.prot >= 25 && share(macro.prot, 4) >= 0.2;
  const loC = !!macro && macro.carb <= 30 && share(macro.carb, 4) <= 0.26;
  const loF = !!macro && share(macro.fat, 9) <= 0.3;
  const loCal = !!macro && macro.kcal <= 500;
  if (hp) labels.push('High protein');
  if (loC) labels.push('Low carb');
  if (loF) labels.push('Low fat');
  const keto = !!macro && macro.carb <= 15;
  if (keto) labels.push('Keto');
  if (loCal) labels.push('Under 500 kcal');

  const ab = ABOUT[r.id] || ['', ''];
  const out: Info = {
    avoids, veg, vegan, pesc, hp, loC, loF, loCal, keto, macro, labels, protein,
    type: TYPE[r.m] || 'Meal',
    meals: md.meals || [MEAL_NAME[r.m]],
    eq: md.eq || ['Stovetop'],
    cui: md.cui || '',
    about: ab[0] || '',
    tip: ab[1] || '',
  };
  cache.set(r.id, out);
  return out;
}

export const defaultPrefs = (): Prefs => ({
  units: 'metric', diet: 'any', avoid: [], eq: ['Stovetop', 'Oven', 'Air fryer', 'Microwave'],
  maxT: 0, cui: [], goals: [], maxCal: 0, maxIng: 0, minProt: 0, maxCarb: 0, maxFat: 0, minFib: 0, maxSug: 0,
});

/**
 * Diet is one pick-one list. Nutrition (calories, protein, carbs, fat) is set separately
 * with simple per-serving limits. Things to leave out live in one list, P.avoid.
 */
export const DIET_CHOICES: [string, string, string][] = [
  ['any', 'Everything', '🍽️'], ['pescatarian', 'Pescatarian', '🐟'], ['vegetarian', 'Vegetarian', '🥦'], ['vegan', 'Vegan', '🌱'],
];
export const dietOn = (P: Prefs, k: string) => P.diet === k;
export const toggleDiet = (P: Prefs, k: string): Prefs => ({ ...P, diet: k as Prefs['diet'] });
export type NutKey = 'maxCal' | 'minProt' | 'maxCarb' | 'maxFat' | 'minFib' | 'maxSug';
/**
 * Nutrition sliders, all per serving. 0 in prefs = Any (no limit). Added sugar "none" is stored as -1.
 * min/max/step: slider range; start: value used when "Any" is switched off;
 * words: [upper bound, word] from low to high, the last one catches the rest.
 */
export type NutSlider = { k: NutKey; name: string; unit: string; least: boolean; min: number; max: number; step: number; start: number; words: [number, string][] };
export const NUTRITION_SLIDERS: NutSlider[] = [
  { k: 'maxCal', name: 'Calories', unit: ' kcal', least: false, min: 300, max: 900, step: 50, start: 650, words: [[450, 'Light'], [700, 'Balanced'], [9999, 'Hearty']] },
  { k: 'minProt', name: 'Protein', unit: 'g', least: true, min: 10, max: 50, step: 5, start: 30, words: [[19, 'Some'], [29, 'Balanced'], [39, 'High'], [999, 'Very high']] },
  { k: 'maxCarb', name: 'Carbs', unit: 'g', least: false, min: 10, max: 100, step: 5, start: 60, words: [[20, 'Keto'], [35, 'Low'], [65, 'Balanced'], [999, 'High']] },
  { k: 'maxFat', name: 'Fat', unit: 'g', least: false, min: 10, max: 50, step: 5, start: 30, words: [[15, 'Low'], [30, 'Balanced'], [999, 'High']] },
  { k: 'minFib', name: 'Fiber', unit: 'g', least: true, min: 2, max: 15, step: 1, start: 8, words: [[4, 'Some'], [7, 'Balanced'], [11, 'High'], [999, 'Very high']] },
  { k: 'maxSug', name: 'Added sugar', unit: 'g', least: false, min: 0, max: 15, step: 1, start: 4, words: [[0, 'None'], [4, 'Low'], [8, 'Moderate'], [999, 'High']] },
];
/** Slider value <-> stored value (sugar 0 is stored as -1 so it isn't "Any"). */
export const nutGet = (P: Prefs, n: NutSlider) => (P[n.k] < 0 ? 0 : P[n.k]);
export const nutSet = (n: NutSlider, v: number) => (n.k === 'maxSug' && v === 0 ? -1 : v);
export const nutWord = (n: NutSlider, v: number) => n.words.find(([hi]) => v <= hi)![1];
export const nutText = (n: NutSlider, v: number) => `${n.least ? 'At least' : 'Up to'} ${v}${n.unit}`;
/** Snap a number into a slider's range and step (used for older saves). */
export const snapTo = (n: NutSlider, v: number) => (v === 0 ? 0 : v < 0 ? -1 : Math.min(n.max, Math.max(n.min, Math.round(v / n.step) * n.step)));
/** Keto works with any diet above: it is the carb limit set to 15g (anything up to 20g counts as keto). */
export const ketoOn = (P: Prefs) => P.maxCarb > 0 && P.maxCarb <= 20;
export const toggleKeto = (P: Prefs): Prefs => ({ ...P, maxCarb: ketoOn(P) ? 0 : 15 });
/** Leave-out items that the chosen diet already rules out, so they aren't offered twice. */
export const COVERED_BY_DIET: Record<string, string[]> = {
  pescatarian: ['beef', 'pork'],
  vegetarian: ['beef', 'pork', 'fish', 'shellfish'],
  vegan: ['beef', 'pork', 'fish', 'shellfish', 'eggs', 'dairy'],
};

/** Short words for what the person has set, for a one-line summary. Empty means nothing set. */
export function prefSummary(P: Prefs, avoidNames: Record<string, string>): string[] {
  const out: string[] = [];
  for (const [k, l, e] of DIET_CHOICES) if (k !== 'any' && dietOn(P, k)) out.push(`${e} ${l}`);
  const covered = COVERED_BY_DIET[P.diet] || [];
  for (const a of P.avoid) if (!covered.includes(a)) out.push(`No ${(avoidNames[a] || a).toLowerCase()}`);
  if (P.maxT) out.push(`${P.maxT} min or less`);
  for (const n of NUTRITION_SLIDERS) if (P[n.k]) out.push(`${nutWord(n, nutGet(P, n))} ${n.name.toLowerCase()}`);
  if (P.maxIng) out.push(`${P.maxIng} ingredients or fewer`);
  return out;
}

/** Does this recipe suit the person's preferences? */
export function fits(r: Recipe, P: Prefs): boolean {
  const f = info(r);
  if (P.diet === 'vegetarian' && !f.veg) return false;
  if (P.diet === 'vegan' && !f.vegan) return false;
  if (P.diet === 'pescatarian' && !(f.veg || f.pesc)) return false;
  for (const a of P.avoid) if (f.avoids.has(a)) return false;
  if (P.maxIng && r.i.filter(([id]) => !ing(id)?.staple).length > P.maxIng) return false;
  if (!f.eq.every((e) => e === 'No cooking' || P.eq.includes(e))) return false;
  if (P.maxT && r.t > P.maxT) return false;
  const m = f.macro;
  const cal = P.maxCal;
  if ((cal || P.minProt || P.maxCarb || P.maxFat || P.minFib || P.maxSug) && !m) return false;
  if (m) {
    if (cal && m.kcal > cal) return false;
    if (P.minProt && m.prot < P.minProt) return false;
    if (P.maxCarb && m.carb > P.maxCarb) return false;
    if (P.maxFat && m.fat > P.maxFat) return false;
    if (P.minFib && m.fib < P.minFib) return false;
    if (P.maxSug && m.added > Math.max(0, P.maxSug)) return false;
  }
  return true;
}

/** Lower sorts first: favourite cuisines, then main meals, then nutrition goals. */
export function prefRank(r: Recipe, P: Prefs): number {
  const f = info(r);
  let s = P.cui.includes(f.cui) ? 0 : 1000;
  if (f.type !== 'Meal') s += 5000;
  if (f.macro) {
    if (P.minProt) s -= f.macro.prot;
    if (P.maxCarb) s += f.macro.carb;
    if (P.maxFat) s += f.macro.fat;
    if (P.minFib) s -= f.macro.fib * 3;
    if (P.maxSug) s += f.macro.added * 2;
  }
  return s;
}

function dishTypes(r: Recipe) {
  const n = r.n.toLowerCase(), ids = r.i.map((x) => x[0]), d = new Set<string>();
  if (/bowl/.test(n)) d.add('bowls');
  if (ids.includes('pasta') || ids.includes('rice_noodles') || /pasta|noodle|stroganoff|scampi/.test(n)) d.add('pasta');
  if (/taco|wrap|quesadilla|pita|burrito(?! bowl)|fajita/.test(n)) d.add('tacos');
  if (/soup|stew|chili|curry|masala|tikka/.test(n)) d.add('soups');
  if (/salad|caesar/.test(n)) d.add('salads');
  if (/sheet-pan|skillet|one-pot|shakshuka|baked|stir-fry/.test(n)) d.add('onepan');
  return d;
}

export function matchCategory(r: Recipe, k: string, fav: (id: string) => boolean): boolean {
  const f = info(r);
  switch (k) {
    case 'all': return true;
    case 'quick': return r.t <= 20;
    case 'veg': return f.veg;
    case 'vegan': return f.vegan;
    case 'hp': return f.hp;
    case 'loC': return f.loC;
    case 'loF': return f.loF;
    case 'loCal': return f.loCal;
    case 'keto': return f.keto;
    case 'gf': return !f.avoids.has('gluten');
    case 'df': return !f.avoids.has('dairy');
    case 'Breakfast': case 'Snack': return f.type === k;
    case 'fav': return fav(r.id);
    case 'Air fryer': case 'Oven': case 'No cooking': return f.eq.includes(k);
    case 'bowls': case 'pasta': case 'tacos': case 'soups': case 'salads': case 'onepan': return dishTypes(r).has(k);
    default: return f.protein === k;
  }
}

export function searchText(r: Recipe): string {
  const f = info(r);
  return [r.n, ...r.i.map(([id]) => ing(id)?.name || id), ...f.labels, f.cui, ...f.eq, f.type, ...f.meals, f.protein]
    .join(' ').toLowerCase();
}

/* ---------- Quantities ---------- */

/**
 * Total of each ingredient needed for the meals not cooked yet.
 * With the app state given, "My portion" is counted too: the person's own serving can be bigger or smaller.
 */
export function needs(plan: PlanEntry[], S?: AppState): Record<string, number> {
  const n: Record<string, number> = {};
  for (const e of plan) {
    if (e.cooked) continue;
    const r = recipe(e.r);
    if (!r) continue;
    const sv = S ? servingsFor(S, e) : e.s;
    for (const [id, q] of r.i) n[id] = (n[id] || 0) + (q * sv) / 2;
  }
  return n;
}

export const shoppingCount = (plan: PlanEntry[], S?: AppState) =>
  Object.keys(needs(plan, S)).filter((id) => ing(id) && !ing(id)!.staple).length;

/** How many of a recipe's ingredients are new to the current list (lower = cheaper to add). */
export function newItemsFor(r: Recipe, n: Record<string, number>) {
  return r.i.filter(([id]) => { const g = ing(id); return g && !g.staple && !n[id]; }).length;
}
export function sharedFor(r: Recipe, n: Record<string, number>) {
  return r.i.filter(([id]) => { const g = ing(id); return g && !g.staple && n[id]; }).length;
}

export function fmt(q: number): string {
  const w = Math.floor(q + 1e-9), f = q - w;
  const fr: [number, string][] = [[0.25, '¼'], [0.33, '⅓'], [0.5, '½'], [0.67, '⅔'], [0.75, '¾']];
  let best = '', bd = 1;
  for (const [v, s] of fr) { const dd = Math.abs(f - v); if (dd < bd) { bd = dd; best = s; } }
  if (f < 0.12) return String(w || (q > 0 ? '¼' : 0));
  if (f > 0.88) return String(w + 1);
  return (w ? w : '') + best;
}

function unitLabel(u: string, q: number) {
  if (!u) return '';
  if (u === 'lb' || u === 'oz' || u === 'tbsp' || u === 'tsp' || (u === 'cup' && q <= 1)) return u;
  if (u === 'cup') return 'cups';
  if (u === 'bunch') return q > 1 ? 'bunches' : 'bunch';
  if (u === 'inch') return 'in';
  if (u === 'clove' || u === 'can' || u === 'slice' || u === 'head') return q > 1 ? u + 's' : u;
  return u;
}

export function qtyText(g: Ingredient, q: number, units: Prefs['units']): string {
  if (units !== 'imperial' && (g.unit === 'lb' || g.unit === 'oz')) {
    let gr = q * (g.unit === 'lb' ? 453.6 : 28.35);
    if (gr >= 1000) return Math.round(gr / 100) / 10 + ' kg';
    gr = gr >= 100 ? Math.round(gr / 50) * 50 : Math.max(10, Math.round(gr / 10) * 10);
    return gr + ' g';
  }
  return fmt(q) + (g.unit ? ' ' + unitLabel(g.unit, q) : '');
}

/**
 * What to pick up at the store, for the grocery list. Things sold whole are rounded up
 * ("1 bunch", not "¼ bunch"), and small amounts of things sold by the head, piece, loaf
 * or jar say so, with the amount the meals use in brackets.
 */
export function buyText(g: Ingredient, q: number, units: Prefs['units']): string {
  const up = Math.max(1, Math.ceil(q - 1e-9));
  const packs = Math.max(1, Math.ceil(q / g.pack - 1e-9));
  const need = qtyText(g, q, units);
  const n = (word: string, k: number) => `${k} ${word}${k > 1 ? (word.endsWith('h') ? 'es' : 's') : ''}`;
  switch (g.unit) {
    case 'clove': return `${n('head', packs)} (${need})`;
    case 'inch': return `1 piece (${need})`;
    case 'bunch': case 'head': case 'can': return `${up} ${unitLabel(g.unit, up)}`;
    case '': return String(up);
    case 'slice': return `${n(g.id === 'bread' ? 'loaf' : 'pack', packs).replace('loafs', 'loaves')} (${need})`;
    case 'tbsp': case 'tsp': return g.staple ? need : `${n('jar', packs)} (${need})`;
    default: return need;
  }
}

export const ingredientLine = (id: string, q: number, servings: number, units: Prefs['units']) => {
  const g = ing(id);
  return g ? `${qtyText(g, (q * servings) / 2, units)} ${g.name.toLowerCase()}` : id;
};

export function subsFor(id: string, avoid: string[]): string {
  const t = SUBS[id] || '';
  if (!t) return '';
  const parts = t.split(/, | or /).filter((x) => !AVOID_KEYWORDS.some(([k, rx]) => avoid.includes(k) && rx.test(x.toLowerCase())));
  if (!parts.length) return '';
  return parts.length === 1 ? parts[0] : parts.slice(0, -1).join(', ') + ' or ' + parts[parts.length - 1];
}

/* ---------- Grocery list ---------- */

export type ListRow = { id: string; g: Ingredient; q: number; left: number };
export type ListModel = {
  aisles: { aisle: string; rows: ListRow[] }[];
  staples: ListRow[];
  toGet: number;
  leftoverTip: { row: ListRow; recipe: Recipe } | null;
};

const PERISHABLE = new Set(['Produce', 'Meat & Seafood', 'Dairy & Eggs', 'Bakery']);
const NO_TIP = new Set(['butter', 'parmesan', 'potato', 'carrot', 'bread', 'tortillas', 'eggs', 'garlic', 'onion', 'ginger']);

export function listModel(S: AppState): ListModel {
  const n = needs(S.plan, S);
  const rows: ListRow[] = [];
  for (const id in n) {
    const g = ing(id);
    if (!g) continue;
    const packs = Math.ceil(n[id] / g.pack - 1e-9);
    rows.push({ id, g, q: n[id], left: packs * g.pack - n[id] });
  }
  const buy = rows.filter((r) => !r.g.staple);
  const staples = rows.filter((r) => r.g.staple).sort((a, b) => a.g.name.localeCompare(b.g.name));
  const toGet =
    buy.filter((r) => !S.checks[r.id] && S.have[r.id] !== true).length +
    S.extras.filter((x) => !x.done).length +
    staples.filter((r) => S.have[r.id] === false && !S.checks[r.id]).length;

  const aisles = AISLES.filter((a) => a !== 'Pantry staples')
    .map((aisle) => ({ aisle, rows: buy.filter((r) => r.g.aisle === aisle).sort((x, y) => x.g.name.localeCompare(y.g.name)) }))
    .filter((a) => a.rows.length);

  let leftoverTip: ListModel['leftoverTip'] = null;
  const inPlan = new Set(S.plan.map((e) => e.r));
  for (const r of buy.slice().sort((a, b) => b.left / b.g.pack - a.left / a.g.pack)) {
    if (!PERISHABLE.has(r.g.aisle) || NO_TIP.has(r.id)) continue;
    if (r.left / r.g.pack < 0.35 || (r.g.pack === 1 && r.left < 0.5)) continue;
    const cand = RECIPES.filter((x) => !inPlan.has(x.id) && fits(x, S.prefs) && x.i.some(([id]) => id === r.id))
      .sort((a, b) => newItemsFor(a, n) - newItemsFor(b, n));
    if (cand.length) { leftoverTip = { row: r, recipe: cand[0] }; break; }
  }
  return { aisles, staples, toGet, leftoverTip };
}

export function listAsText(S: AppState): string {
  const m = listModel(S);
  const lines: string[] = ['Grocery list'];
  for (const a of m.aisles) {
    const open = a.rows.filter((r) => !S.checks[r.id] && S.have[r.id] !== true);
    if (!open.length) continue;
    lines.push('', a.aisle);
    for (const r of open) lines.push(`- ${r.g.name} (${buyText(r.g, r.q, S.prefs.units)})`);
  }
  const extra = [
    ...m.staples.filter((r) => S.have[r.id] === false && !S.checks[r.id]).map((r) => r.g.name),
    ...S.extras.filter((x) => !x.done).map((x) => x.name),
  ];
  if (extra.length) { lines.push('', 'Other'); for (const x of extra) lines.push(`- ${x}`); }
  return lines.join('\n');
}

/* ---------- Picking meals ---------- */

/**
 * Picks meals for the person. Variety comes first: a protein, cuisine or dish type already
 * in the plan counts against a recipe, so you don't get three chicken dinners. Sharing
 * ingredients with the plan is a smaller bonus that keeps the grocery list short.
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

function pickOne(S: AppState, plan: PlanEntry[], exclude: Set<string>, rand: () => number): string | null {
  const tally = (key: (r: Recipe) => string[]) => {
    const t: Record<string, number> = {};
    for (const e of plan) { const r = recipe(e.r); if (r) for (const k of key(r)) t[k] = (t[k] || 0) + 1; }
    return t;
  };
  const dishes = (r: Recipe) => [...dishTypes(r)];
  const n = needs(plan);
  const taken = new Set(plan.map((e) => e.r));
  const prot = tally((r) => [info(r).protein]);
  const cui = tally((r) => [info(r).cui]);
  const dish = tally(dishes);
  const aim = mealAim(S);
  // Advanced targets: aim each new meal so the set as a whole lands on the per-meal target.
  const sum = { kcal: 0, prot: 0 };
  let counted = 0;
  if (aim) for (const e of plan) { const r = recipe(e.r); const m = r && scaledMacro(S, r); if (m) { sum.kcal += m.kcal; sum.prot += m.prot; counted++; } }
  const want = aim && {
    kcal: Math.min(aim.kcal * 1.4, Math.max(aim.kcal * 0.6, aim.kcal * (counted + 1) - sum.kcal)),
    prot: Math.max(aim.prot * 0.6, aim.prot * (counted + 1) - sum.prot),
  };
  const all = RECIPES.filter((r) => !taken.has(r.id) && !exclude.has(r.id) && fits(r, S.prefs) && info(r).type === 'Meal');
  // Advanced variety: hard rules first; if nothing is left, fall back to the soft ones below.
  const blocked = varietyBlock(S, plan);
  const strict = blocked ? all.filter((r) => !blocked(r)) : all;
  const cands = (strict.length ? strict : all)
    .map((r) => {
      const f = info(r);
      const repeat = (prot[f.protein] || 0) * 40 + (cui[f.cui] || 0) * 10 + dishes(r).reduce((a, d) => a + (dish[d] || 0) * 12, 0);
      const shared = sharedFor(r, n) * 4 - newItemsFor(r, n) * 2;
      const liked = S.favs.includes(r.id) || (S.reviews[r.id]?.stars || 0) >= 4 ? 8 : 0;
      const pref = prefRank(r, S.prefs) / 100;
      let target = 0;
      const m = aim && want ? scaledMacro(S, r) : null;
      if (aim && want) {
        if (!m) target = 60;
        else {
          target += (Math.abs(m.kcal - want.kcal) / aim.kcal) * 80;
          target += (Math.max(0, want.prot - m.prot) / Math.max(1, aim.prot)) * 80;
          if (aim.carb) target += (Math.max(0, m.carb - aim.carb) / aim.carb) * 40;
          if (aim.fat) target += (Math.max(0, m.fat - aim.fat) / aim.fat) * 40;
          target += Math.abs(portionOf(S, r) - 1) * 10;
        }
      }
      return { r, score: repeat - shared - liked + pref + target + rand() * 15 };
    })
    .sort((a, b) => a.score - b.score);
  if (!cands.length) return null;
  const top = cands.slice(0, 4);
  return top[Math.floor(rand() * top.length)].r.id;
}

/* ---------- Advanced (Pro): targets, portions, variety ---------- */

export const DEFAULT_TARGETS: Targets = { on: false, kcal: 2000, prot: 100, carb: 0, fat: 0, meals: 2 };
export const DEFAULT_VARIETY: Variety = { prot: 0, cui: 0, meal: 0 };
export const DEFAULT_PORTION: Portion = { on: false, by: 'prot' };

/**
 * Share of the day's target that Mealset meals cover, by how many a day come from Mealset.
 * One main meal is about 40% of a day, two about 70% (breakfast and snacks are the rest), three all of it.
 */
export const DAY_SHARE = [0, 0.4, 0.7, 1];

export type Aim = { kcal: number; prot: number; carb: number; fat: number };

/** What one Mealset meal should give, per serving, when Daily targets is on. */
export function mealAim(S: AppState): Aim | null {
  const t = S.targets;
  if (!t?.on) return null;
  const k = DAY_SHARE[t.meals] / t.meals;
  return { kcal: t.kcal * k, prot: t.prot * k, carb: t.carb * k, fat: t.fat * k };
}

/** How big the person's own serving is (1 = a normal serving), when My portion is on. Quarter steps, 0.5 to 2. */
export function portionOf(S: AppState, r: Recipe): number {
  if (!S.portion?.on) return 1;
  const aim = mealAim(S);
  const m = info(r).macro;
  if (!aim || !m) return 1;
  const f = S.portion.by === 'kcal' ? aim.kcal / Math.max(1, m.kcal) : aim.prot / Math.max(1, m.prot);
  return Math.min(2, Math.max(0.5, Math.round(f * 4) / 4));
}

/** Servings to cook and shop for: the person's own serving replaces one normal serving. */
export const servingsFor = (S: AppState, e: PlanEntry) => {
  const r = recipe(e.r);
  return r ? Math.max(0.5, e.s + portionOf(S, r) - 1) : e.s;
};

/** One serving's nutrition, sized to the person's portion. */
export function scaledMacro(S: AppState, r: Recipe): Macro | null {
  const m = info(r).macro;
  if (!m) return null;
  const f = portionOf(S, r);
  if (f === 1) return m;
  const k = (x: number) => Math.round(x * f);
  return { kcal: Math.round((m.kcal * f) / 10) * 10, prot: k(m.prot), carb: k(m.carb), fat: k(m.fat), fib: k(m.fib), sug: k(m.sug), added: k(m.added) };
}

export type DayTotals = {
  /** an average day and the matching target (Mealset's share), per person */
  day: Aim;
  goal: Aim;
  meals: number;
  /** 'ok', or what is off most, as a short phrase */
  status: string;
  ok: boolean;
};

/** An average day from the meals in My meals, for one person, against the targets. Null when targets are off or no meal has nutrition. */
export function dayTotals(S: AppState): DayTotals | null {
  const t = S.targets;
  const aim = mealAim(S);
  if (!t?.on || !aim) return null;
  const ms = S.plan.map((e) => recipe(e.r)).filter(Boolean).map((r) => scaledMacro(S, r!)).filter(Boolean) as Macro[];
  if (!ms.length) return null;
  const avg = (k: keyof Aim) => ms.reduce((a, m) => a + m[k], 0) / ms.length;
  const day = { kcal: Math.round((avg('kcal') * t.meals) / 10) * 10, prot: Math.round(avg('prot') * t.meals), carb: Math.round(avg('carb') * t.meals), fat: Math.round(avg('fat') * t.meals) };
  const sh = DAY_SHARE[t.meals];
  const goal = { kcal: Math.round((t.kcal * sh) / 10) * 10, prot: Math.round(t.prot * sh), carb: Math.round(t.carb * sh), fat: Math.round(t.fat * sh) };
  const dk = day.kcal - goal.kcal;
  let status = 'On target';
  if (Math.abs(dk) > goal.kcal * 0.1) status = `${Math.abs(Math.round(dk / 10) * 10).toLocaleString()} kcal ${dk > 0 ? 'over' : 'under'}`;
  else if (day.prot < goal.prot * 0.9) status = `${goal.prot - day.prot}g protein short`;
  else if (goal.carb && day.carb > goal.carb * 1.1) status = `${day.carb - goal.carb}g carbs over`;
  else if (goal.fat && day.fat > goal.fat * 1.1) status = `${day.fat - goal.fat}g fat over`;
  return { day, goal, meals: t.meals, status, ok: status === 'On target' };
}

/** "Work it out for me": a rough day from goal, activity and weight. Not medical advice; the person can change it. */
export function estimateTargets(goal: 'lose' | 'keep' | 'gain', active: 0 | 1 | 2, kg: number): { kcal: number; prot: number } {
  const keep = kg * [28, 32, 36][active];
  const kcal = goal === 'lose' ? keep * 0.8 : goal === 'gain' ? keep * 1.1 : keep;
  const prot = kg * (goal === 'keep' ? 1.6 : goal === 'lose' ? 1.8 : 2);
  return {
    kcal: Math.min(4500, Math.max(1200, Math.round(kcal / 50) * 50)),
    prot: Math.min(300, Math.max(40, Math.round(prot / 5) * 5)),
  };
}

const DAY = 864e5;

/** When each meal was last cooked, from My meals and Past meals. */
function cookedLog(S: AppState): { r: Recipe; at: number }[] {
  const out: { r: Recipe; at: number }[] = [];
  const add = (e: PlanEntry, fallback: number) => { const r = recipe(e.r); if (r && e.cooked) out.push({ r, at: e.at || fallback }); };
  for (const e of S.plan) add(e, 0);
  for (const p of S.past || []) for (const e of p.meals) add(e, p.at);
  return out;
}

/**
 * Advanced variety as a test: true means "too soon for this one". Looks at meals cooked in the
 * last few days and at the meals planned next to it (planned meals count as one a day per Mealset meal).
 * Null when no rule is set.
 */
export function varietyBlock(S: AppState, plan: PlanEntry[]): ((r: Recipe) => boolean) | null {
  const v = S.variety;
  if (!v || (!v.prot && !v.cui && !v.meal)) return null;
  const now = Date.now();
  const log = cookedLog(S);
  const perDay = S.targets?.on ? S.targets.meals : 1;
  const upcoming = plan.filter((e) => !e.cooked).map((e) => recipe(e.r)).filter(Boolean) as Recipe[];
  const near = (days: number) => [
    ...log.filter((x) => now - x.at < days * DAY).map((x) => x.r),
    ...upcoming.slice(-Math.max(1, days * perDay - 1)),
  ];
  const prots = new Set(v.prot ? near(v.prot).map((r) => info(r).protein) : []);
  const cuis = new Set(v.cui ? near(v.cui).map((r) => info(r).cui).filter(Boolean) : []);
  const meals = new Set(v.meal ? log.filter((x) => now - x.at < v.meal * DAY).map((x) => x.r.id) : []);
  return (r) => meals.has(r.id) || prots.has(info(r).protein) || (!!info(r).cui && cuis.has(info(r).cui));
}

/* ---------- Cook mode ---------- */

const ADJ = new Set('yellow fresh baby firm ground long-grain dry shredded grated crumbled frozen rolled red sandwich boneless peeled smoked sirloin basil crushed extra fillets chunks green'.split(' '));

/** The ingredients a step mentions, with amounts. */
export function stepIngredients(r: Recipe, step: string, servings: number, units: Prefs['units']): string[] {
  const t = step.toLowerCase(), out: string[] = [];
  for (const [id, q] of r.i) {
    const g = ing(id);
    if (!g) continue;
    const words = g.name.toLowerCase().replace(/\(.*?\)|,.*$/g, '').split(/[\s-]+/).filter((w) => w.length > 2 && !ADJ.has(w));
    if (words.some((w) => new RegExp('\\b(' + w + '|' + w.replace(/e?s$/, '') + ')(e?s)?\\b').test(t))) {
      const name = g.name.toLowerCase().replace(/,.*$/, '').replace(/ \(dry\)/, '');
      out.push((g.staple && g.unit === 'tsp' ? '' : qtyText(g, (q * servings) / 2, units) + ' ') + name);
    }
  }
  return out;
}

/** Minutes mentioned in a step, for a one-tap timer. "8 to 10 minutes" gives 10. */
export function stepMinutes(step: string): number {
  const m = step.match(/(\d+)(?:\s*(?:to|-)\s*(\d+))?\s*min/i);
  const v = m ? +(m[2] || m[1]) : 0;
  return v >= 3 ? v : 0;
}

/** "Use what I have": the main ingredients people keep at home, in three groups. */
export const HAVE_GROUPS: [string, string[]][] = [
  ['Protein', ['chicken_breast', 'chicken_thigh', 'ground_beef', 'steak', 'ground_turkey', 'pork_tenderloin', 'bacon', 'salmon', 'cod', 'shrimp', 'tuna', 'eggs', 'tofu', 'paneer', 'chickpeas', 'black_beans', 'lentils']],
  ['Vegetables', ['spinach', 'broccoli', 'bell_pepper', 'zucchini', 'mushrooms', 'tomato', 'cucumber', 'carrot', 'potato', 'sweet_potato', 'cauliflower', 'cabbage', 'kale', 'avocado']],
  ['Carbs and dairy', ['rice', 'pasta', 'quinoa', 'rice_noodles', 'tortillas', 'bread', 'feta', 'cheddar', 'greek_yogurt', 'coconut_milk']],
].map(([g, ids]) => [g as string, (ids as string[]).filter((id) => !!ing(id))]);
// Plain names for the chips, where the ingredient name says more than needed.
const HAVE_NAME: Record<string, string> = {
  steak: 'Steak', salmon: 'Salmon', cod: 'Cod', tofu: 'Tofu', lentils: 'Lentils', spinach: 'Spinach', potato: 'Potatoes',
  cabbage: 'Cabbage', rice: 'Rice', tortillas: 'Tortillas', bread: 'Bread', rice_noodles: 'Rice noodles', greek_yogurt: 'Greek yogurt',
};
/** Short chip name: "Chicken thighs, boneless" -> "Chicken thighs", "Quinoa (dry)" -> "Quinoa". */
export const shortName = (id: string) => HAVE_NAME[id] || (ing(id)?.name || id).split(',')[0].replace(/\s*\(.*\)$/, '');
/** How many of the person's ingredients a recipe uses. */
export const haveCount = (r: Recipe, fridge: string[]) => r.i.filter(([id]) => fridge.includes(id)).length;
const HAVE_PROTEIN = new Set(HAVE_GROUPS[0][1]);
/**
 * Meals worth showing for "Use what I have": they use at least one of the picked
 * ingredients, and when a protein was picked, they use one of those proteins.
 */
export const usesWhatIHave = (r: Recipe, fridge: string[]) => {
  if (!haveCount(r, fridge)) return false;
  const prots = fridge.filter((id) => HAVE_PROTEIN.has(id));
  return !prots.length || r.i.some(([id]) => prots.includes(id));
};
