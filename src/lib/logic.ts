// Recipe facts, preference filtering, grocery list maths and cooking helpers.
// Ported from the Forkcast prototype. Pure functions: no React, no storage.
import { ADDED_SUGAR, FIBER_SUGAR } from '../data/fiber';
import {
  ABOUT, AISLES, AVOID_KEYWORDS, AVOID_TAGS, DIET_TAGS, INGREDIENTS, META,
  NUTRITION, PROTEINS, RECIPES, RETIRED, SUBS,
} from '../data/recipes';
import { ingCountName, ingName, recipeText, subParts } from '../i18n/content';
import { lang, lower, t, t as tx, unit } from '../i18n';
import { STEP_TITLES } from '../data/steps';
import { AMOUNT, NUM, UNIT, pieces } from './amounts';
import type { AppState, Ingredient, PlanEntry, Prefs, Recipe } from './types';

export const ing = (id: string): Ingredient | null => {
  const a = INGREDIENTS[id];
  return a ? { id, name: a[0], unit: a[1], pack: a[2], aisle: a[4], staple: !!a[5] } : null;
};

const BY_ID = new Map(RECIPES.map((r) => [r.id, r]));
/** A recipe by id. A retired id gives the recipe that replaced it. */
export const recipe = (id: string) => BY_ID.get(id) || BY_ID.get(RETIRED[id]);
/** The current id for a saved one (retired recipes point to their twin). */
export const liveId = (id: string) => (BY_ID.has(id) ? id : RETIRED[id] || id);

/* ---------- Recipe text in the person's language (English when not translated) ---------- */

/** The recipe's name. */
export const rName = (r: Recipe) => recipeText(r.id)?.n || r.n;
/** The short description under the photo, and the chef's tip. */
export const aboutOf = (r: Recipe) => recipeText(r.id)?.a || ABOUT[r.id]?.[0] || '';
export const tipOf = (r: Recipe) => recipeText(r.id)?.p || ABOUT[r.id]?.[1] || '';
/** The short title over step k (from 0). */
export const stepTitle = (r: Recipe, k: number) => recipeText(r.id)?.t?.[k] || STEP_TITLES[r.id]?.[k] || '';
/** "[4]" patties and "[1 lime|limes]" in a step, for the servings being cooked. */
const countPieces = (step: string, servings: number) => pieces(step, servings, (n, one, many) => {
  if (one === undefined) return fmt(n);
  // French and Portuguese say "1½ egg", the others "1½ eggs".
  const single = ['fr', 'pt'].includes(lang()) ? n < 2 : n <= 1;
  return `${fmt(n)} ${single ? one : many}`;
});
/** Step k (from 0), with its amounts scaled to the servings. */
export function stepText(r: Recipe, k: number, servings: number): string {
  const en = r.s[k];
  const tr = recipeText(r.id)?.s?.[k];
  if (!tr) return scaleStep(en, servings);
  const am = stepAmounts(en, servings);
  return countPieces(tr, servings).replace(/\{(\d+)\}/g, (m, i) => (am[+i] ? `${am[+i][0].replace(' to ', ` ${t('to')} `)} ${unit(am[+i][1])}` : m));
}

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
  paleo: boolean;
  macro: Macro | null;
  labels: string[];
  protein: string;
  type: 'Breakfast' | 'Meal' | 'Snack' | 'Dessert';
  meals: string[];
  eq: string[];
  cui: string;
  about: string;
  tip: string;
};

/** Not Paleo: grains, beans and lentils, soy, peanuts, dairy, refined sugar and sugary sauces. */
const NOT_PALEO = new Set(('bread tortillas rice pasta oats quinoa rice_noodles egg_noodles corn pita naan burger_buns breadcrumbs flour cornstarch dumplings '
  + 'black_beans chickpeas lentils kidney_beans cannellini hummus frozen_peas edamame tofu tempeh soy_sauce miso peanuts peanut_butter '
  + 'milk greek_yogurt butter cheddar parmesan feta mozzarella fresh_mozzarella halloumi cream_cheese cream paneer sour_cream cheese_slices ricotta cottage_cheese '
  + 'brown_sugar ketchup bbq_sauce mayo gochujang enchilada_sauce curry_paste pesto '
  + 'chili_bean_paste oyster_sauce corn_tortillas couscous rice_paper green_lentils sugar dark_chocolate ladyfingers mascarpone').split(' '));
/** Where the first ingredient found isn't the real main ingredient ('' = none). */
const PROTEIN_FIX: Record<string, string> = {
  eggplant_parm: 'Veggie-packed', zoodle_alfredo: 'Veggie-packed', halloumi_traybake: 'Veggie-packed',
  mapo_tofu: 'Tofu', huevos_bowls: 'Eggs',
};
const SAVOURY_SNACK = new Set(['avo_toast', 'hummus_plate', 'roast_chickpeas']);
/** Kind of meal, where the name alone gets it wrong ("chili" flakes are not a chili, a tray bake is one pan). */
const DISH_FIX: Record<string, string[]> = {
  avo_toast: [], salmon_pineapple_salsa: [], chili_crisp_shrimp: ['salads'], summer_rolls: ['tacos'],
  tuna_wrap: ['tacos'], pork_schnitzel: [], sheet_shawarma_chicken: ['onepan'],
  coconut_dal: ['soups'], butter_chicken: ['soups'], lamb_tagine: ['soups'], misir_wot: ['soups'], beef_goulash: ['soups'],
  beef_keema: ['soups'], aloo_gobi: ['soups'], spanish_chicken_rice: ['onepan'], dumpling_bake: ['onepan'],
  harissa_chicken_veg: ['onepan'], halloumi_traybake: ['onepan'], cauli_chickpea_traybake: ['onepan'],
  fajita_cauli_bowl: ['bowls'], beef_burrito_skillet: ['onepan'], lomo_saltado: [],
};
const TYPE: Record<string, Info['type']> = { B: 'Breakfast', L: 'Meal', D: 'Meal', S: 'Snack', T: 'Dessert' };
const MEAL_NAME: Record<string, string> = { B: 'Breakfast', L: 'Lunch', D: 'Dinner', S: 'Snack', T: 'Dessert' };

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
  if (r.id in PROTEIN_FIX) protein = PROTEIN_FIX[r.id];
  // Desserts and sweet breakfasts have no "main ingredient", so they never show under Veggie, Eggs and so on.
  else if (r.m === 'T' || ((r.m === 'B' || r.m === 'S') && protein === 'Veggie-packed' && !SAVOURY_SNACK.has(r.id))) protein = '';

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
  // A dessert is never offered as a "light", "low fat" or "keto" choice, even when its numbers would pass.
  const sweet = r.m === 'T';
  const hp = !sweet && !!macro && macro.prot >= 25 && share(macro.prot, 4) >= 0.2;
  const loC = !sweet && !!macro && macro.carb <= 30 && share(macro.carb, 4) <= 0.26;
  const loF = !sweet && !!macro && share(macro.fat, 9) <= 0.3;
  const loCal = !sweet && !!macro && macro.kcal <= 500;
  if (hp) labels.push('High protein');
  if (loC) labels.push('Low carb');
  if (loF) labels.push('Low fat');
  const keto = !sweet && !!macro && macro.carb <= 15;
  if (keto) labels.push('Keto');
  const paleo = !r.i.some(([id]) => NOT_PALEO.has(id));
  if (paleo) labels.push('Paleo');
  if (loCal) labels.push('Under 500 kcal');

  const ab = ABOUT[r.id] || ['', ''];
  const out: Info = {
    avoids, veg, vegan, pesc, hp, loC, loF, loCal, keto, paleo, macro, labels, protein,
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
  ['flexitarian', 'Flexitarian', '🥗'], ['paleo', 'Paleo', '🍖'],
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
export const nutText = (n: NutSlider, v: number) => t(n.least ? 'At least {v}' : 'Up to {v}', { v: `${v}${n.unit === ' kcal' ? ' ' + t('kcal') : t('g')}` });
/** Snap a number into a slider's range and step (used for older saves). */
export const snapTo = (n: NutSlider, v: number) => (v === 0 ? 0 : v < 0 ? -1 : Math.min(n.max, Math.max(n.min, Math.round(v / n.step) * n.step)));
/** Keto works with any diet above: it is the carb limit set to 15g (anything up to 20g counts as keto). */
export const ketoOn = (P: Prefs) => P.maxCarb > 0 && P.maxCarb <= 20;
export const toggleKeto = (P: Prefs): Prefs => ({ ...P, maxCarb: ketoOn(P) ? 0 : 15 });
/** Low carb is the carb limit set to 35g a serving (21-35g counts). Keto and Low carb replace each other. */
export const lowCarbOn = (P: Prefs) => P.maxCarb > 20 && P.maxCarb <= 35;
export const toggleLowCarb = (P: Prefs): Prefs => ({ ...P, maxCarb: lowCarbOn(P) ? 0 : 35 });
/** Flexitarian: every meal is allowed, but meat meals come up less (mostly plants, fish, eggs). */
export const isMeat = (r: Recipe) => { const f = info(r); return !f.veg && !f.pesc; };
/** Leave-out items that the chosen diet already rules out, so they aren't offered twice. */
export const COVERED_BY_DIET: Record<string, string[]> = {
  pescatarian: ['beef', 'pork'],
  vegetarian: ['beef', 'pork', 'fish', 'shellfish'],
  vegan: ['beef', 'pork', 'fish', 'shellfish', 'eggs', 'dairy'],
  paleo: ['gluten', 'dairy', 'peanuts', 'soy'],
};

/** Short words for what the person has set, for a one-line summary. Empty means nothing set. */
export function prefSummary(P: Prefs, avoidNames: Record<string, string>): string[] {
  const out: string[] = [];
  for (const [k, l, e] of DIET_CHOICES) if (k !== 'any' && dietOn(P, k)) out.push(`${e} ${t(l)}`);
  const covered = COVERED_BY_DIET[P.diet] || [];
  for (const a of P.avoid) if (!covered.includes(a)) out.push(t('No {thing}', { thing: lower(t(avoidNames[a] || a)) }));
  if (P.maxT) out.push(t('{n} min or less', { n: P.maxT }));
  for (const n of NUTRITION_SLIDERS) if (P[n.k]) out.push(t('{word} {nutrient}', { word: t(nutWord(n, nutGet(P, n))), nutrient: lower(t(n.name)) }));
  if (P.maxIng) out.push(t('{n} ingredients or fewer', { n: P.maxIng }));
  return out;
}

/** Does this recipe suit what the person eats: the diet, the foods they leave out, and keto or low carb? */
export function suitsDiet(r: Recipe, P: Prefs): boolean {
  const f = info(r);
  if (P.diet === 'vegetarian' && !f.veg) return false;
  if (P.diet === 'vegan' && !f.vegan) return false;
  if (P.diet === 'pescatarian' && !(f.veg || f.pesc)) return false;
  if (P.diet === 'paleo' && !f.paleo) return false;
  for (const a of P.avoid) if (f.avoids.has(a)) return false;
  return !((ketoOn(P) || lowCarbOn(P)) && (!f.macro || f.macro.carb > P.maxCarb));
}

/** Does this recipe suit all of the person's preferences? */
export function fits(r: Recipe, P: Prefs): boolean {
  if (!suitsDiet(r, P)) return false;
  const f = info(r);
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
  if (P.diet === 'flexitarian' && isMeat(r)) s += 500;
  if (f.macro) {
    if (P.minProt) s -= f.macro.prot;
    if (P.maxCarb) s += f.macro.carb;
    if (P.maxFat) s += f.macro.fat;
    if (P.minFib) s -= f.macro.fib * 3;
    if (P.maxSug) s += f.macro.added * 2;
  }
  return s;
}

export function dishTypes(r: Recipe) {
  // Bowls, pasta, soups and so on are kinds of main meal: breakfasts, snacks and desserts have their own chips.
  if (r.m === 'B' || r.m === 'S' || r.m === 'T') return new Set<string>();
  if (DISH_FIX[r.id]) return new Set(DISH_FIX[r.id]);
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
    case 'Breakfast': case 'Snack': case 'Dessert': return f.type === k;
    case 'fav': return fav(r.id);
    case 'Air fryer': case 'Oven': case 'No cooking': return f.eq.includes(k);
    case 'bowls': case 'pasta': case 'tacos': case 'soups': case 'salads': case 'onepan': return dishTypes(r).has(k);
    default: return f.protein === k;
  }
}

/* ---------- Filter on Recipes (for browsing now; Settings are the always-on rules) ---------- */

export type RecipeFilter = { time: number; prot: string[]; kind: string[]; goal: string[]; cui: string[]; cook: string[] };
export const EMPTY_FILTER: RecipeFilter = { time: 0, prot: [], kind: [], goal: [], cui: [], cook: [] };
type Opt = [string, string, string];
/** Each group: [key, emoji, label]. Within a group any one may match; every group used must match. */
export const FILTER_GROUPS: { k: 'prot' | 'kind' | 'goal' | 'cook'; title: string; opts: Opt[] }[] = [
  { k: 'prot', title: 'Main ingredient', opts: [['Chicken', '🍗', 'Chicken'], ['Beef', '🥩', 'Beef'], ['Pork', '🐖', 'Pork'], ['Turkey', '🦃', 'Turkey'], ['Lamb', '🐑', 'Lamb'], ['Fish', '🐟', 'Fish'], ['Shrimp', '🦐', 'Shrimp'], ['Eggs', '🥚', 'Eggs'], ['Beans & lentils', '🫘', 'Beans & lentils'], ['Tofu', '🧈', 'Tofu'], ['Veggie-packed', '🥦', 'Veggie']] },
  { k: 'kind', title: 'Kind of meal', opts: [['bowls', '🥣', 'Bowls'], ['pasta', '🍝', 'Pasta & noodles'], ['tacos', '🌮', 'Tacos & wraps'], ['soups', '🍲', 'Soups & curries'], ['salads', '🥬', 'Salads'], ['onepan', '🫕', 'One pan'], ['Breakfast', '🍳', 'Breakfast'], ['Snack', '🍎', 'Snacks'], ['Dessert', '🍰', 'Desserts']] },
  { k: 'goal', title: 'Goal', opts: [['hp', '💪', 'High protein'], ['loCal', '🥗', 'Light'], ['loC', '🥑', 'Low carb']] },
  { k: 'cook', title: 'Cooking', opts: [['Air fryer', '💨', 'Air fryer'], ['Oven', '🔥', 'Oven'], ['No cooking', '🥪', 'No cooking']] },
];
export const FILTER_TIMES: [number, string][] = [[0, 'Any'], [20, '20 min'], [30, '30 min'], [45, '45 min']];

export function matchFilter(r: Recipe, F: RecipeFilter): boolean {
  const no = () => false;
  if (F.time && r.t > F.time) return false;
  if (F.prot.length && !F.prot.includes(info(r).protein)) return false;
  if (F.cui.length && !F.cui.includes(info(r).cui)) return false;
  for (const g of ['kind', 'goal', 'cook'] as const) if (F[g].length && !F[g].some((k) => matchCategory(r, k, no))) return false;
  return true;
}

/** The picked filters as small removable chips: [group, key, label]. */
export function filterChips(F: RecipeFilter): [keyof RecipeFilter, string, string][] {
  const out: [keyof RecipeFilter, string, string][] = [];
  if (F.time) out.push(['time', String(F.time), t('Under {n} min', { n: F.time })]);
  for (const g of FILTER_GROUPS) for (const k of F[g.k]) out.push([g.k, k, t(g.opts.find((o) => o[0] === k)?.[2] || k)]);
  for (const c of F.cui) out.push(['cui', c, t(c)]);
  return out;
}
export const filterCount = (F?: RecipeFilter) => (F ? filterChips(F).length : 0);

/** For "What I have": the things a meal still needs from the store (pantry staples left out). */
export const stillToBuy = (r: Recipe, fridge: string[]) =>
  r.i.filter(([id]) => { const g = ing(id); return g && !g.staple && !fridge.includes(id); }).map(([id]) => lower(shortName(id)));

export function searchText(r: Recipe): string {
  const f = info(r);
  const words = [r.n, ...r.i.map(([id]) => ing(id)?.name || id), ...f.labels, f.cui, ...f.eq, f.type, ...f.meals, f.protein].filter(Boolean);
  // In another language, its words count too (English still works).
  if (lang() !== 'en') words.push(rName(r), ...r.i.map(([id]) => ingName(id)), ...[...f.labels, f.cui, ...f.eq, f.type, ...f.meals, f.protein].filter(Boolean).map((w) => t(w)));
  return words.join(' ').toLowerCase();
}

/* ---------- Quantities ---------- */

/** Total of each ingredient needed for the meals not cooked yet. */
export function needs(plan: PlanEntry[]): Record<string, number> {
  const n: Record<string, number> = {};
  for (const e of plan) {
    if (e.cooked) continue;
    const r = recipe(e.r);
    if (!r) continue;
    for (const [id, q] of r.i) n[id] = (n[id] || 0) + (q * e.s) / 2;
  }
  return n;
}

/**
 * The ticks on the grocery list after the meals change. A tick goes when no meal needs the ingredient
 * any more, or when more has to be bought than before; the rest stays ticked.
 */
export function keepTicks(before: AppState, S: AppState): AppState {
  if (before.plan === S.plan) return S;
  const old = needs(before.plan), now = needs(S.plan);
  const packs = (id: string, q: number) => Math.ceil(q / ing(id)!.pack - 1e-9);
  // Weighed and measured things are bought by the amount; the rest by the piece, bunch, can or jar.
  const more = (id: string) => (/^(g|ml|cup|lb|oz)$/.test(ing(id)!.unit) ? now[id] > (old[id] || 0) + 1e-9 : packs(id, now[id]) > packs(id, old[id] || 0));
  const checks = { ...S.checks }, have = { ...S.have };
  for (const id of Object.keys(checks)) {
    const g = ing(id);
    if (!checks[id] || !g) continue;
    // A pantry staple that ran out was bought: it's at home again.
    if (!now[id]) { delete checks[id]; if (g.staple && have[id] === false) delete have[id]; }
    else if (!g.staple && more(id)) delete checks[id];
  }
  return { ...S, checks, have };
}

export const shoppingCount = (plan: PlanEntry[]) =>
  Object.keys(needs(plan)).filter((id) => ing(id) && !ing(id)!.staple).length;

/** How many of a recipe's ingredients are new to the current list (lower = cheaper to add). */
export function newItemsFor(r: Recipe, n: Record<string, number>) {
  return r.i.filter(([id]) => { const g = ing(id); return g && !g.staple && !n[id]; }).length;
}
export function sharedFor(r: Recipe, n: Record<string, number>) {
  return r.i.filter(([id]) => { const g = ing(id); return g && !g.staple && n[id]; }).length;
}

/** Cooking time: "45 min", "1 h 15 min", "4 h". */
export const timeText = (m: number) => (m < 60 ? t('{n} min', { n: m }) : m % 60 ? t('{h} h {m} min', { h: Math.floor(m / 60), m: m % 60 }) : t('{h} h', { h: m / 60 }));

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
  return unit(unitLabelEn(u, q));
}
function unitLabelEn(u: string, q: number) {
  if (!u) return '';
  if (u === 'lb' || u === 'oz' || u === 'tbsp' || u === 'tsp' || (u === 'cup' && q <= 1)) return u;
  if (u === 'cup') return 'cups';
  if (u === 'bunch') return q > 1 ? 'bunches' : 'bunch';
  if (u === 'pinch') return q > 1 ? 'pinches' : 'pinch';
  if (u === 'inch') return 'in';
  if (u === 'clove' || u === 'can' || u === 'slice' || u === 'head') return q > 1 ? u + 's' : u;
  return u;
}

/** Cans come in many sizes, so every can says which one: [metric, imperial] for one can. */
const CAN_SIZE: Record<string, [number, string, number, string]> = {
  canned_tomato: [400, 'g', 14, 'oz'],
  black_beans: [425, 'g', 15, 'oz'], chickpeas: [425, 'g', 15, 'oz'], kidney_beans: [425, 'g', 15, 'oz'], cannellini: [425, 'g', 15, 'oz'],
  coconut_milk: [400, 'ml', 13.5, 'fl oz'],
  tuna: [140, 'g', 5, 'oz'],
  enchilada_sauce: [284, 'ml', 10, 'fl oz'],
};

function canSize(id: string, q: number, units: Prefs['units']): string {
  const c = CAN_SIZE[id];
  if (!c) return '';
  const [m, mu, i, iu] = units === 'imperial' ? [c[2], c[3], c[0], c[1]] : [c[0], c[1], c[2], c[3]];
  const size = `${m} ${unit(mu)} / ${i} ${unit(iu)}`;
  if (q > 1.01) return ` (${t('{size} each', { size })})`;
  if (q > 0.99) return ` (${size})`;
  // Part of a can: say how much that is.
  const part = (x: number, u: string) => (u === 'oz' || u === 'fl oz' ? Math.round(x * q * 2) / 2 : Math.round((x * q) / 10) * 10) + ' ' + unit(u);
  return ` (${t('about {amount}', { amount: `${part(m, mu)} / ${part(i, iu)}` })})`;
}

/** "2 tomatoes", "1 lime": names of things counted one by one, plural when there are more than one. */
export function countName(g: Ingredient, q: number, name = g.name.toLowerCase()): string {
  // Other languages: the name as written for one or for many.
  if (lang() !== 'en') return g.unit ? lower(ingName(g.id)) : ingCountName(g.id, q) || lower(ingName(g.id));
  if (g.unit) return name;
  // One of something sold in a bag of many: "1 carrot", "1 egg", "1 bay leaf".
  if (q <= 1.01) return name.replace(/(\w+)$/, (w) => (/ves$/.test(w) ? w.slice(0, -3) + 'f' : /[^aeiou]ies$/.test(w) ? w.slice(0, -3) + 'y' : /[^s]s$/.test(w) ? w.slice(0, -1) : w));
  if (/s$|s \(|zucchini|bread$/.test(name)) return name;
  return name.replace(/(\w+)$/, (w) => (/[^aeiou]o$/.test(w) && w !== 'avocado' ? w + 'es' : /(ch|sh|x)$/.test(w) ? w + 'es' : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's'));
}

export function qtyText(g: Ingredient, q: number, units: Prefs['units']): string {
  if (units !== 'imperial' && (g.unit === 'lb' || g.unit === 'oz')) {
    let gr = q * (g.unit === 'lb' ? 453.6 : 28.35);
    if (gr >= 1000) return Math.round(gr / 100) / 10 + ' ' + unit('kg');
    gr = gr >= 100 ? Math.round(gr / 50) * 50 : Math.max(10, Math.round(gr / 10) * 10);
    return gr + ' ' + unit('g');
  }
  return fmt(q) + (g.unit ? ' ' + unitLabel(g.unit, q) : '') + (g.unit === 'can' ? canSize(g.id, q, units) : '');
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
  const n = (word: string, k: number) => `${k} ${unit(`${word}${k > 1 ? (word.endsWith('h') ? 'es' : 's') : ''}`.replace('loafs', 'loaves'))}`;
  switch (g.unit) {
    case 'clove': return `${n('head', packs)} (${need})`;
    case 'inch': return `1 ${unit('piece')} (${need})`;
    case 'bunch': case 'head': return `${up} ${unitLabel(g.unit, up)}`;
    case 'can': return `${up} ${unitLabel(g.unit, up)}${canSize(g.id, up, units)}`;
    case '': return String(up);
    case 'slice': return `${n(g.id === 'bread' ? 'loaf' : 'pack', packs)} (${need})`;
    case 'tbsp': case 'tsp': return g.staple ? need : `${n('jar', packs)} (${need})`;
    default: return need;
  }
}

export const ingredientLine = (id: string, q: number, servings: number, units: Prefs['units']) => {
  const g = ing(id);
  if (!g) return id;
  const x = (q * servings) / 2;
  return `${qtyText(g, x, units)} ${countName(g, x)}`;
};

// Swaps the leave-out words don't catch, by what the person leaves out and by diet.
const NOT_IN: Record<string, RegExp> = {
  dairy: /jack|ricotta|padano|pecorino|provolone|halloumi|paneer|mascarpone|half-and-half|brioche|naan/,
  gluten: /muffin|\bnaan|pita|cracker|^wraps|buns|gnocchi|fettuccine|cake|crust|dumpling|potsticker/,
  pescatarian: /chicken|turkey|\bham\b|sausage|lamb|drumstick/,
  vegetarian: /chicken|turkey|\bham\b|sausage|lamb|drumstick|dumpling|potsticker/,
  vegan: /chicken|turkey|\bham\b|sausage|lamb|drumstick|dumpling|potsticker|honey/,
  paleo: /\brice\b|quinoa|oats?\b|\bcorn|beans?\b|lentil|chickpea|\bpeas\b|sugar|margarine/,
};
// Not dairy, whatever the name says: "coconut cream", "sunflower butter".
const PLANT = /\b(?:oat|soy|almond|coconut|peanut|sunflower(?: seed)?) (?:milk|cream|butter)\b|butternut/g;

/** What to buy instead, leaving out anything the person doesn't eat. */
export function subsFor(id: string, P: Prefs): string {
  const no = new Set([...P.avoid, ...(COVERED_BY_DIET[P.diet] || []), P.diet]);
  const bad = (x: string) => AVOID_KEYWORDS.some(([k, rx]) => no.has(k) && rx.test(k === 'dairy' ? x.replace(PLANT, '') : x))
    || [...no].some((k) => NOT_IN[k]?.test(x));
  const en = SUBS[id] || '';
  if (!en) return '';
  // The English parts decide what's left out; the person's language is shown.
  const tr = subParts(id);
  const all = en.split(/, | or /);
  const parts = all.map((x, k) => [x, (tr && tr[k]) || x.replace(/^or /, '')]).filter(([x]) => !bad(x.toLowerCase())).map(([, x]) => x)
    // A translation may join two English parts into one, leaving the other empty.
    .filter(Boolean);
  if (!parts.length) return '';
  // Nothing left out: the English reads best as it was written.
  if (!tr && parts.length === all.length) return en;
  return parts.length === 1 ? parts[0] : t('{list} or {last}', { list: parts.slice(0, -1).join(t(', ')), last: parts[parts.length - 1] });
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
  const n = needs(S.plan);
  const rows: ListRow[] = [];
  for (const id in n) {
    const g = ing(id);
    if (!g) continue;
    const packs = Math.ceil(n[id] / g.pack - 1e-9);
    rows.push({ id, g, q: n[id], left: packs * g.pack - n[id] });
  }
  const buy = rows.filter((r) => !r.g.staple);
  const staples = rows.filter((r) => r.g.staple).sort((a, b) => ingName(a.id).localeCompare(ingName(b.id)));
  const toGet =
    buy.filter((r) => !S.checks[r.id] && S.have[r.id] !== true).length +
    S.extras.filter((x) => !x.done).length +
    staples.filter((r) => S.have[r.id] === false && !S.checks[r.id]).length;

  const aisles = AISLES.filter((a) => a !== 'Pantry staples')
    .map((aisle) => ({ aisle, rows: buy.filter((r) => r.g.aisle === aisle).sort((x, y) => ingName(x.id).localeCompare(ingName(y.id))) }))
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
  const lines: string[] = [t('Grocery list')];
  for (const a of m.aisles) {
    const open = a.rows.filter((r) => !S.checks[r.id] && S.have[r.id] !== true);
    if (!open.length) continue;
    lines.push('', t(a.aisle));
    for (const r of open) lines.push(`- ${ingName(r.id)} (${buyText(r.g, r.q, S.prefs.units)})`);
  }
  const extra = [
    ...m.staples.filter((r) => S.have[r.id] === false && !S.checks[r.id]).map((r) => ingName(r.id)),
    ...S.extras.filter((x) => !x.done).map((x) => x.name),
  ];
  if (extra.length) { lines.push('', t('Other')); for (const x of extra) lines.push(`- ${x}`); }
  return lines.join('\n');
}

/* ---------- Cook mode ---------- */

const ADJ = new Set('yellow fresh baby firm ground long grain all purpose dry shredded grated crumbled frozen rolled red sandwich boneless peeled smoked sirloin basil crushed extra fillets chunks green'.split(' '));

const ALIAS: Record<string, string[]> = { mayo: ['mayo'], basil: ['basil'] };
const CHEESES = new Set(['cheddar', 'mozzarella', 'cheese_slices', 'fresh_mozzarella', 'parmesan', 'feta', 'halloumi', 'paneer', 'ricotta', 'goat_cheese']);

// Ingredients that must be named in full to count ("fish sauce", not just "fish").
const MATCH: Record<string, string> = {
  sesame_oil: 'sesame oil', fish_sauce: 'fish sauce', soy_sauce: 'soy sauce|soy', rice_vinegar: 'rice vinegar|vinegar',
  red_wine_vinegar: 'vinegar', chili_powder: 'chili powder', chili_flakes: 'chili flakes', chili_crisp: 'chili crisp',
  curry_paste: 'curry paste', green_curry_paste: 'curry paste', tomato_paste: 'tomato paste', coconut_milk: 'coconut milk',
  peanut_butter: 'peanut butter', cream_cheese: 'cream cheese', sour_cream: 'sour cream', cottage_cheese: 'cottage cheese',
  bbq_sauce: 'bbq sauce|bbq|sauce', worcestershire: 'worcestershire', italian_seasoning: 'italian seasoning', garam_masala: 'garam masala',
  green_onion: 'green onions?', red_onion: 'red onions?|onions?', green_beans: 'green beans|beans', egg_noodles: 'egg noodles|noodles',
  rice_noodles: 'rice noodles|noodles', bean_sprouts: 'bean sprouts|sprouts', sun_dried_tomatoes: 'sun-dried tomato(?:es)?',
  canned_tomato: 'tomato(?:es)?', pasta: 'pasta|spaghetti|macaroni|fettuccine|lasagna', bell_pepper: 'peppers?', brown_sugar: 'sugar', nori: 'seaweed|nori', marinara: 'marinara',
  enchilada_sauce: 'enchilada sauce|sauce', black_beans: 'black beans|beans?', kidney_beans: 'kidney beans|beans', cannellini: 'cannellini|beans',
  stew_beef: 'beef',
  lamb_shoulder: 'lamb',
  dried_lime: 'dried limes?|limes?',
  fenugreek: 'fenugreek',
  barberries: 'barberries',
  berbere: 'berbere',
  allspice: 'allspice',
  thyme: 'thyme',
  curry_powder: 'curry powder',
  mint: 'mint',
  chili_bean_paste: 'chili bean paste|bean paste',
  oyster_sauce: 'oyster sauce',
  bay_leaves: 'bay leaf|bay leaves',
  chipotle: 'chipotle',
  corn_tortillas: 'tortillas?',
  cinnamon: 'cinnamon',
  dried_apricots: 'apricots',
  couscous: 'couscous',
  rice_paper: 'rice papers?',
  sumac: 'sumac',
  lemongrass: 'lemongrass',
  green_lentils: 'lentils',
  ham: 'ham',
  almond_milk: 'almond milk',
  baking_powder: 'baking powder',
  sugar: 'sugar',
  rosewater: 'rosewater',
  pistachios: 'pistachios',
  apples: 'apples?',
  dark_chocolate: 'chocolate',
  ladyfingers: 'ladyfingers?',
  mascarpone: 'mascarpone',
  instant_coffee: 'coffee',
  cocoa: 'cocoa',
  vanilla: 'vanilla',
};
// Phrases that name one ingredient, so they don't count for its look-alikes.
const OTHERS: [RegExp, string][] = ([
  ['sesame oil', 'sesame_oil'], ['fish sauce', 'fish_sauce'], ['soy sauce', 'soy_sauce'], ['rice vinegar', 'rice_vinegar'],
  ['red wine vinegar', 'red_wine_vinegar'], ['chili powder', 'chili_powder'], ['chili flakes', 'chili_flakes'], ['chili crisp', 'chili_crisp'],
  ['(?:green )?curry paste', 'curry_paste|green_curry_paste'], ['tomato paste', 'tomato_paste'], ['coconut milk', 'coconut_milk'], ['peanut butter', 'peanut_butter'],
  ['cream cheese', 'cream_cheese'], ['sour cream', 'sour_cream'], ['cottage cheese', 'cottage_cheese'], ['green onions?', 'green_onion'],
  ['red onions?', 'red_onion'], ['green beans', 'green_beans'], ['egg noodles', 'egg_noodles'], ['rice noodles', 'rice_noodles'],
  ['bean sprouts', 'bean_sprouts'], ['sun-dried tomato(?:es)?', 'sun_dried_tomatoes'], ['(?:canned|crushed|diced) (?:[a-z]+ )?tomato(?:es)?', 'canned_tomato'],
  ['cauliflower rice', 'cauliflower'], ['black beans', 'black_beans'], ['kidney beans', 'kidney_beans'], ['scrambled eggs', ''],
  ['(?:salt (?:and|or)|pinch of|black|more|of) pepper', ''], ['pasta water', ''], ['pineapple can', ''], ['olives', 'olives'],
  ['dried limes?', 'dried_lime'], ['rice papers?', 'rice_paper'], ['almond milk', 'almond_milk'], ['chili bean paste', 'chili_bean_paste'],
  ['oyster sauce', 'oyster_sauce'], ['curry powder', 'curry_powder'], ['baking powder', 'baking_powder'], ['cocoa powder', 'cocoa'],
] as [string, string][]).map(([p, o]) => [new RegExp('\\b' + p + '\\b', 'g'), o]);

const FRAC: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };
const num = (x: string) => { const m = x.replace(' ', '').match(/^(\d+(?:\.\d+)?)?([½¼¾⅓⅔⅛])?$/); return m ? (+(m[1] || 0)) + (m[2] ? FRAC[m[2]] : 0) : 0; };
const plural = (u: string, q: number) => (/^(cup|can|clove)s?$/.test(u) ? u.replace(/s$/, '') + (q > 1 ? 's' : '') : u);

/** "2 tbsp on each slice" or "¼ cup per pancake": there are more slices, but each one still gets the same. */
const perPiece = (after: string) => /^[^.,;(]*\b(?:(?:to|on|over) each|per (?!side)|oil each)\b/.test(after);

/**
 * Steps are written for 2 servings. This scales the amounts in a step ("2 tbsp oil", "1¼ cups water")
 * to the servings being cooked. Sizes in brackets that say "each" (a jar, a muffin cup) stay as they are.
 */
export function scaleStep(text: string, servings: number): string {
  const step = countPieces(text, servings);
  const f = servings / 2;
  if (f === 1) return step;
  return step.replace(/\([^)]*\)|[^(]+/g, (part) => (part.startsWith('(') && /each|muffin|tin/.test(part) ? part : part.replace(AMOUNT, (m: string, a: string, b: string | undefined, u: string, at: number, all: string) => {
    // Salt for the pasta water stays the same: the pot of water doesn't grow with the servings.
    if (u === 'tbsp' && all.startsWith(' salt', at + m.length)) return m;
    if (perPiece(all.slice(at + m.length))) return m;
    const x = num(a) * f, y = b ? num(b) * f : 0;
    return `${fmt(x)}${b ? ` to ${fmt(y)}` : ''} ${plural(u, y || x)}`;
  })));
}

/**
 * The amounts in a step, in order, scaled to the servings like scaleStep does: [number, unit].
 * Translated steps have {0}, {1}… where these go, so the numbers and units stay right in any language.
 */
export function stepAmounts(step: string, servings: number): [string, string][] {
  const f = servings / 2, out: [string, string][] = [];
  for (const part of step.match(/\([^)]*\)|[^(]+/g) || []) {
    const keep = part.startsWith('(') && /each|muffin|tin/.test(part);
    for (const m of part.matchAll(AMOUNT)) {
      const [all, a, b, u] = m;
      const at = (m.index || 0) + all.length;
      if (keep || f === 1 || (u === 'tbsp' && part.startsWith(' salt', at)) || perPiece(part.slice(at))) { out.push([`${a}${b ? ` to ${b}` : ''}`, u]); continue; }
      const x = num(a) * f, y = b ? num(b) * f : 0;
      out.push([`${fmt(x)}${b ? ` to ${fmt(y)}` : ''}`, plural(u, y || x)]);
    }
  }
  return out;
}


/**
 * The ingredients a step mentions, with the amount this step uses: the amount written in the step
 * ("2 tbsp oil"), half for "half the", nothing for "the rest of the", otherwise the whole amount.
 */
export function stepIngredients(r: Recipe, step: string, servings: number, units: Prefs['units']): string[] {
  const t = countPieces(step, 2).toLowerCase(), out: string[] = [];
  for (const [id, q] of r.i) {
    const g = ing(id);
    if (!g) continue;
    const words = g.name.toLowerCase().replace(/\(.*?\)|,.*$/g, '').split(/[\s-]+/).filter((w) => w.length > 2 && !ADJ.has(w));
    // Words people use for the same thing: "the mayo", "the cheese" (when the recipe has one cheese), "basil".
    const cheeses = r.i.filter(([x]) => CHEESES.has(x)).length;
    if (ALIAS[id]) words.push(...ALIAS[id]);
    if (CHEESES.has(id) && cheeses === 1) words.push('cheese');
    // Sesame oil is "the oil" when it's the only oil.
    const rx = (id === 'sesame_oil' && !r.i.some(([x]) => x === 'olive_oil') ? 'sesame oil|oil' : MATCH[id]) || words.map((w) => '(?:' + w + '|' + w.replace(/e?s$/, '') + ')(?:e?s)?').join('|');
    // Tell look-alikes apart: "sesame oil" is not the olive oil, "rice vinegar" not the rice, "salt and
    // pepper" not the bell pepper. Each phrase only counts for the ingredient it names.
    let tt = t;
    for (const [phrase, owner] of OTHERS) if (!owner.split('|').includes(id)) tt = tt.replace(phrase, ' ');
    // When a recipe has fresh tomatoes too, the can is only the one called canned or crushed.
    if (id === 'canned_tomato' && r.i.some(([x]) => x === 'tomato') && !/\b(?:canned|crushed|diced) (?:[a-z]+ )?tomato/.test(t)) continue;
    if (!rx || !new RegExp('\\b(' + rx + ')\\b').test(tt)) continue;
    // The words that match are English; what's shown is in the person's language.
    const name = lang() === 'en' ? g.name.toLowerCase().replace(/,.*$/, '').replace(/ \(dry\)/, '') : lower(ingName(id).replace(/,.*$/, '').replace(/\s*\(.*\)$/, ''));
    const said = tt.match(new RegExp(`(${NUM})(?: ?(?:to|-) ?(${NUM}))? (${UNIT}) (?:of (?:the )?)?(?:[a-z]+ )?(?:${rx})\\b(?! water)`));
    if (said && said[3].startsWith('can')) { out.push(qtyText(g, num(said[1]) * servings / 2, units) + ' ' + name); continue; }
    if (said && !perPiece(tt.slice((said.index || 0) + said[0].length))) {
      const [amt, u] = stepAmounts(`${said[1]}${said[2] ? ` to ${said[2]}` : ''} ${said[3]}`, servings)[0];
      out.push(`${amt.replace(' to ', ` ${tx('to')} `)} ${unit(u)} ${name}`);
      continue;
    }
    if (new RegExp(`(?:rest|remaining|last) (?:of )?(?:the )?(?:[a-z]+ )?(?:${rx})\\b`).test(tt)) { out.push(tx('rest of the {thing}', { thing: name })); continue; }
    const part = new RegExp(`\\bhalf (?:of )?the (?:[a-z]+ )?(?:${rx})\\b`).test(tt) ? 0.5 : 1;
    const x = (q * servings * part) / 2;
    out.push((g.staple && g.unit === 'tsp' ? '' : qtyText(g, x, units) + ' ') + countName(g, x, name));
  }
  return out;
}

/** Minutes mentioned in a step, for a one-tap timer. "8 to 10 minutes" gives 10. */
export function stepMinutes(step: string): number {
  // The first time of 3 minutes or more ("about 1 minute" to heat a pan doesn't hide the 6 minutes after it).
  for (const m of step.matchAll(/(\d+)(?:\s*(?:to|-)\s*(\d+))?\s*min/gi)) { const v = +(m[2] || m[1]); if (v >= 3) return v; }
  return 0;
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
  edamame: 'Edamame', celery: 'Celery', corn: 'Corn', frozen_peas: 'Peas',
};
/** Short chip name: "Chicken thighs, boneless" -> "Chicken thighs", "Quinoa (dry)" -> "Quinoa". */
export const shortName = (id: string) => (lang() === 'en' ? HAVE_NAME[id] || ing(id)?.name || id : ingName(id)).split(',')[0].replace(/\s*\(.*\)$/, '');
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
