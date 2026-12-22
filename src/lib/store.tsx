// App state, saved on the phone with AsyncStorage so plans and lists survive closing the app.
// Later, accounts and sync can be added here without touching the screens.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { deviceLang, isLang, setLang } from '../i18n';
import { defaultPrefs, liveId, NUTRITION_SLIDERS, snapTo } from './logic';
import { balance, boxPlan, together } from './prepPlan';
import type { AppState, Cooked, PastSet, PlanEntry, PrepRun, Prefs, Recipe } from './types';

const KEY = 'forkcast.state.v1'; // old name kept so saved plans survive the rename

export const defaults = (): AppState => ({
  v: 1, hh: 2, plan: [], checks: {}, have: {}, extras: [], reviews: {}, saved: [], log: [], pickN: 2, favs: [], intro: false, analytics: true, cooks: 0, prefs: defaultPrefs(),
});

function normalize(raw: unknown): AppState {
  const d = defaults();
  if (!raw || typeof raw !== 'object') return d;
  const s = migrateIds(raw as Partial<AppState>);
  return {
    ...d,
    ...s,
    v: 1,
    plan: Array.isArray(s.plan) ? s.plan : [],
    extras: Array.isArray(s.extras) ? s.extras : [],
    saved: Array.isArray(s.saved) ? s.saved : [],
    past: Array.isArray(s.past) ? s.past : [],
    log: Array.isArray(s.log) ? s.log : logFromPast(s),
    fridge: Array.isArray(s.fridge) ? s.fridge : [],
    week: s.week && typeof s.week.on === 'boolean' ? s.week : { on: false, n: 4, last: 0 },
    checks: s.checks || {},
    have: s.have || {},
    reviews: s.reviews || {},
    pickN: typeof s.pickN === 'number' ? s.pickN : d.pickN,
    // Older saves had no hearts: start with the meals rated 4 or 5 stars.
    favs: Array.isArray(s.favs) ? s.favs : Object.entries(s.reviews || {}).filter(([, v]) => v.stars >= 4).map(([k]) => k),
    filter: undefined,
    // A session left half way can be picked up again for a few hours.
    prepRun: s.prepRun && Date.now() - s.prepRun.at < 6 * 36e5 ? s.prepRun : undefined,
    lang: isLang(s.lang) ? s.lang : undefined,
    prefs: migratePrefs({ ...d.prefs, ...(s.prefs || {}) }),
  };
}

/** Newest cookings kept: years of cooking, still small enough to save quickly. */
const MAX_LOG = 1500;
/** Finishing the same meal again within a few hours is the same cooking (Finish tapped twice). */
const SAME_COOK = 6 * 36e5;

/**
 * Saves from before the log existed only know when a set of meals was put away, not when each
 * meal was cooked. That day is the closest we have, so older weeks are approximate.
 */
function logFromPast(s: Partial<AppState>): Cooked[] {
  const now = Date.now();
  const cooked = (meals: PlanEntry[], at: number) => meals.filter((e) => e.cooked).map((e) => ({ r: e.r, at }));
  return [
    ...cooked(Array.isArray(s.plan) ? s.plan : [], now),
    ...(Array.isArray(s.past) ? s.past : []).flatMap((x) => cooked(x.meals || [], x.at)),
  ].sort((a, b) => b.at - a.at);
}

/** Recipes that were taken out are swapped for their twin in plans, favourites, history and reviews. */
function migrateIds(s: Partial<AppState>): Partial<AppState> {
  const plan = (p?: PlanEntry[]) => {
    if (!Array.isArray(p)) return p;
    const seen = new Set<string>();
    return p.map((e) => ({ ...e, r: liveId(e.r) })).filter((e) => !seen.has(e.r) && !!seen.add(e.r));
  };
  const reviews = { ...(s.reviews || {}) };
  for (const k of Object.keys(reviews)) {
    const n = liveId(k);
    if (n !== k) { if (!reviews[n]) reviews[n] = reviews[k]; delete reviews[k]; }
  }
  return {
    ...s,
    plan: plan(s.plan),
    past: Array.isArray(s.past) ? s.past.map((x: PastSet) => ({ ...x, meals: plan(x.meals) || [] })) : s.past,
    log: Array.isArray(s.log) ? s.log.map((x) => ({ ...x, r: liveId(x.r) })) : s.log,
    saved: Array.isArray(s.saved) ? s.saved.map((x) => ({ ...x, plan: plan(x.plan) || [] })) : s.saved,
    favs: Array.isArray(s.favs) ? [...new Set(s.favs.map(liveId))] : s.favs,
    reviews,
  };
}

/** Old goal chips become the new nutrition limits; keto becomes a diet; Mediterranean is only a cuisine. */
function migratePrefs(p: Prefs): Prefs {
  // An old daily calorie goal becomes calories per serving; older numbers snap into the slider ranges.
  if (p.dailyCal) p = { ...p, maxCal: Math.round((p.dailyCal * (p.mealsDay === 2 ? 0.45 : 0.3) * 1.1) / 50) * 50, dailyCal: 0 };
  for (const n of NUTRITION_SLIDERS) p = { ...p, [n.k]: snapTo(n, p[n.k] || 0) };
  const g = p.goals || [];
  if (g.length) {
    p = { ...p, goals: [] };
    if (g.includes('hp') && !p.minProt) p.minProt = 35;
    if (g.includes('loC') && !p.maxCarb) p.maxCarb = 30;
    if (g.includes('loF') && !p.maxFat) p.maxFat = 25;
    if (g.includes('keto')) p.maxCarb = 15;
  }
  if ((p.diet as string) === 'keto') p = { ...p, diet: 'any', maxCarb: 15 };
  return p;
}

type Update = (fn: (s: AppState) => AppState) => void;
type Ctx = { state: AppState; ready: boolean; update: Update };
const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(defaults);
  const [ready, setReady] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((t) => { if (t) setState(normalize(JSON.parse(t))); })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {}); }, 300);
  }, [state, ready]);

  const update = useCallback<Update>((fn) => setState((s) => fn(s)), []);
  // Every screen reads its text in this language while rendering.
  setLang(state.lang || deviceLang());
  const value = useMemo(() => ({ state, ready, update }), [state, ready, update]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

/** Saves straight away (before the app restarts to switch to or from a right-to-left language). */
export const saveNow = (s: AppState) => AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});

export function useStore() {
  const c = useContext(StoreContext);
  if (!c) throw new Error('useStore must be used inside StoreProvider');
  return c;
}

/* ---------- Actions ---------- */

/** With Meal prep on, the servings follow the days wanted whenever the meals change. Off: untouched. */
export const fit = (s: AppState): AppState => (s.prep?.on ? { ...s, plan: balance(s.plan, s.hh, s.prep.days) } : s);

export const actions = {
  addMeal: (id: string, servings: number) => (s: AppState): AppState => {
    const has = s.plan.some((p) => p.r === id);
    return fit({ ...s, plan: has ? s.plan.map((p) => (p.r === id ? { ...p, s: servings } : p)) : [...s.plan, { r: id, s: servings }] });
  },
  removeMeal: (id: string) => (s: AppState): AppState => fit({ ...s, plan: s.plan.filter((p) => p.r !== id) }),
  setServings: (id: string, servings: number) => (s: AppState): AppState => ({
    ...s, plan: s.plan.map((p) => (p.r === id ? { ...p, s: Math.max(1, Math.min(12, servings)) } : p)),
  }),
  markCooked: (id: string) => (s: AppState): AppState => ({
    ...s, plan: s.plan.map((p) => (p.r === id ? { ...p, cooked: true } : p)),
  }),
  /** Counts every meal finished in cook mode, planned or not, and remembers when. */
  countCook: (id: string) => (s: AppState): AppState => {
    const now = Date.now(), log = s.log || [];
    const again = log.some((x) => x.r === id && now - x.at < SAME_COOK);
    return { ...s, cooks: (s.cooks || 0) + 1, log: again ? log : [{ r: id, at: now }, ...log].slice(0, MAX_LOG) };
  },
  setPlan: (plan: PlanEntry[]) => (s: AppState): AppState => fit({ ...s, plan }),
  /** Empties the plan and the ticks on the list, ready for next week. */
  clearPlan: () => (s: AppState): AppState => actions.newSet([])(s),
  /** Starts a fresh set of meals: the old set goes into Past meals, and the list starts over. */
  newSet: (plan: PlanEntry[]) => (s: AppState): AppState => fit({
    ...s, plan, checks: {}, extras: s.extras.filter((x) => !x.done), past: archive(s),
    ...(s.prep ? { prep: { on: s.prep.on, days: s.prep.days } } : {}),
  }),
  /** The Meal prep switch. On: servings follow the days. Off: servings go back to what they were. */
  setPrep: (on: boolean) => (s: AppState): AppState => {
    const days = s.prep?.days || 4;
    if (on) return fit({ ...s, prep: { on, days, before: Object.fromEntries(s.plan.map((e) => [e.r, e.s])) } });
    const { had, got } = s.prep || {};
    // Meals were swapped in for meal prep and none of it was cooked: the old ones come back.
    if (had && got && got.every((id) => s.plan.some((e) => e.r === id && !e.cooked))) {
      s = { ...s, plan: [...s.plan.filter((e) => !got.includes(e.r)), ...had.filter((h) => !s.plan.some((e) => e.r === h.r))] };
    }
    const mine = new Set(together(s.plan).map((e) => e.r));
    return { ...s, prep: { on, days }, plan: s.plan.map((e) => (mine.has(e.r) ? { ...e, s: s.prep?.before?.[e.r] || s.hh } : e)) };
  },
  /** Meals that can't be cooked together make room for ones that can (`plan` = the cooked meals plus the new ones). */
  swapToPrep: (plan: PlanEntry[]) => (s: AppState): AppState => {
    const ids = new Set(plan.map((e) => e.r)), old = new Set(s.plan.map((e) => e.r));
    return fit({ ...s, plan, prep: { days: 4, ...s.prep, on: true, had: s.plan.filter((e) => !ids.has(e.r)), got: plan.filter((e) => !old.has(e.r)).map((e) => e.r) } });
  },
  setPrepDays: (days: number) => (s: AppState): AppState => fit({ ...s, prep: { ...s.prep, on: true, days } }),
  setRun: (run: PrepRun | undefined) => (s: AppState): AppState => ({ ...s, prepRun: run }),
  /** The session is done: its meals count as cooked, and the boxes are remembered. */
  finishPrep: (meals: PrepRun['meals']) => (s: AppState): AppState => {
    let n: AppState = { ...s, prepRun: undefined, boxes: { at: Date.now(), meals: boxPlan(meals, s.hh).map(({ r, fridge, freezer, spare }) => ({ r, fridge: fridge + spare, freezer })) } };
    for (const m of meals) n = actions.countCook(m.r)(actions.markCooked(m.r)(n));
    return n;
  },
  clearBoxes: () => (s: AppState): AppState => ({ ...s, boxes: undefined }),
  /**
   * "Plan my week": cooked meals go to Past meals, meals not cooked yet stay, and `plan`
   * (the kept meals plus new picks) becomes the list. The grocery ticks start over.
   */
  weekly: (plan: PlanEntry[]) => (s: AppState): AppState => {
    const cooked = s.plan.filter((e) => e.cooked);
    const past = cooked.length ? [{ at: Date.now(), meals: cooked.map((p) => ({ r: p.r, s: p.s, cooked: true })) }, ...(s.past || [])].slice(0, 30) : s.past;
    const changed = plan.length !== s.plan.length || cooked.length > 0;
    return fit({
      ...s, plan, past, week: { on: true, n: s.week?.n || 4, last: Date.now() },
      ...(changed ? { checks: {}, extras: s.extras.filter((x) => !x.done) } : {}),
    });
  },
  toggleCheck: (id: string) => (s: AppState): AppState => ({ ...s, checks: { ...s.checks, [id]: !s.checks[id] } }),
  uncheckAll: () => (s: AppState): AppState => ({ ...s, checks: {}, extras: s.extras.map((x) => ({ ...x, done: false })) }),
  /** For pantry staples: toggle "I'm out, add it to the list". */
  toggleOut: (id: string) => (s: AppState): AppState => {
    const have = { ...s.have };
    if (have[id] === false) delete have[id]; else have[id] = false;
    return { ...s, have };
  },
  addExtra: (name: string) => (s: AppState): AppState => ({ ...s, extras: [...s.extras, { name }] }),
  toggleExtra: (i: number) => (s: AppState): AppState => ({ ...s, extras: s.extras.map((x, k) => (k === i ? { ...x, done: !x.done } : x)) }),
  removeExtra: (i: number) => (s: AppState): AppState => ({ ...s, extras: s.extras.filter((_, k) => k !== i) }),
  /** Rating 4 or 5 stars also hearts the meal. */
  rate: (id: string, stars: number) => (s: AppState): AppState => ({
    ...s,
    reviews: { ...s.reviews, [id]: { notes: s.reviews[id]?.notes || [], stars } },
    favs: stars >= 4 && !s.favs.includes(id) ? [...s.favs, id] : s.favs,
  }),
  toggleFav: (id: string) => (s: AppState): AppState => ({
    ...s, favs: s.favs.includes(id) ? s.favs.filter((x) => x !== id) : [...s.favs, id],
  }),
  addNote: (id: string, t: string) => (s: AppState): AppState => {
    const r = s.reviews[id] || { stars: 0, notes: [] };
    return { ...s, reviews: { ...s.reviews, [id]: { ...r, notes: [{ t, at: Date.now() }, ...r.notes] } } };
  },
  savePlan: (name: string) => (s: AppState): AppState => ({
    ...s,
    saved: [{ id: String(Date.now()), name, at: Date.now(), plan: s.plan.map((p) => ({ r: p.r, s: p.s })) }, ...s.saved],
  }),
  loadSaved: (id: string) => (s: AppState): AppState => {
    const sp = s.saved.find((x) => x.id === id);
    return sp ? fit({ ...s, plan: sp.plan.map((p) => ({ ...p })), checks: {} }) : s;
  },
  deleteSaved: (id: string) => (s: AppState): AppState => ({ ...s, saved: s.saved.filter((x) => x.id !== id) }),
};

/** Past sets, with the current one added on top (most recent 30 kept). */
function archive(s: AppState): PastSet[] {
  const past = s.past || [];
  if (!s.plan.length) return past;
  return [{ at: Date.now(), meals: s.plan.map((p) => ({ r: p.r, s: p.s, cooked: p.cooked })) }, ...past].slice(0, 30);
}

export const isFav = (s: AppState, id: string) => s.favs.includes(id);
export const inPlan = (s: AppState, r: Recipe | string) => s.plan.some((p) => p.r === (typeof r === 'string' ? r : r.id));
