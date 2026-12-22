/** [name, unit, pack size, pack price, aisle, isPantryStaple?] */
export type IngredientRow = [string, string, number, number, string, number?];

export type Ingredient = {
  id: string;
  name: string;
  unit: string;
  pack: number;
  aisle: string;
  staple: boolean;
};

/** B = breakfast, L = lunch, D = dinner, S = snack, T = dessert (treat). */
export type MealTag = 'B' | 'L' | 'D' | 'S' | 'T';

export type Recipe = {
  id: string;
  /** name */
  n: string;
  m: MealTag;
  /** minutes */
  t: number;
  /** placeholder colour */
  c: string;
  /** ingredients as [ingredient id, quantity for 2 servings] */
  i: [string, number][];
  /** steps */
  s: string[];
};

export type PlanEntry = { r: string; s: number; cooked?: boolean };

export type Prefs = {
  units: 'metric' | 'imperial';
  diet: 'any' | 'pescatarian' | 'vegetarian' | 'vegan' | 'flexitarian' | 'paleo';
  avoid: string[];
  eq: string[];
  maxT: number;
  cui: string[];
  goals: string[];
  maxCal: number;
  maxIng: number;
  /** Per-serving nutrition limits; 0 = any. */
  minProt: number;
  maxCarb: number;
  maxFat: number;
  minFib: number;
  maxSug: number;
  /** Old: a daily calorie goal. Turned into maxCal per serving. */
  dailyCal?: number;
  mealsDay?: number;
};

export type Extra = { name: string; done?: boolean };

export type Review = { stars: number; notes: { t: string; at: number }[] };

/** A plan the person saved to reuse later. */
export type SavedPlan = { id: string; name: string; at: number; plan: PlanEntry[] };

/** A finished set of meals, kept so people can look back and cook favourites again. */
export type PastSet = { at: number; meals: PlanEntry[] };

/** One finished cooking: recipe, and when (ms). */
export type Cooked = { r: string; at: number };

export type PrepRun = {
  meals: { r: string; s: number }[];
  /** the screen they are on */
  i: number;
  at: number;
  /** running timers: when each ends (ms). key = recipe id, or 'rice' */
  timers: Record<string, number>;
  /** chopping and setting out, ticked */
  done: Record<string, boolean>;
};

export type AppState = {
  v: 1;
  /** people in the household, the default number of servings */
  hh: number;
  plan: PlanEntry[];
  /** grocery items ticked off */
  checks: Record<string, boolean>;
  /** pantry staples: false means "I'm out, put it on the list" */
  have: Record<string, boolean>;
  extras: Extra[];
  reviews: Record<string, Review>;
  saved: SavedPlan[];
  /** earlier sets of meals, newest first */
  past?: PastSet[];
  /** every meal finished in cook mode, newest first; feeds the stats and Pick for me */
  log?: Cooked[];
  /** "Use what I have": ingredient ids the person has at home. */
  fridge?: string[];
  /** "Plan my week": on, how many meals to have, and when it last ran (ms). */
  week?: { on: boolean; n: number; last: number };
  /** Recipes filter picked right now (not kept when the app restarts). */
  filter?: import('./logic').RecipeFilter;
  /** how many meals "Pick for me" adds at a time */
  pickN: number;
  /** recipe ids the person hearted */
  favs: string[];
  /** true once the first-time guide has been seen */
  intro?: boolean;
  /** anonymous usage stats; off only when the person switches it off */
  analytics?: boolean;
  /** meals finished in cook mode, all time */
  cooks?: number;
  /** answer to the "which extra would you use?" card: an idea key, or 'no' */
  premiumAsk?: string;
  /**
   * Meal prep: the switch on My meals. `days` = days of food wanted. `before` = servings from
   * before it was switched on, put back when it's switched off.
   */
  prep?: {
    on: boolean; days: number; before?: Record<string, number>;
    /** "Swap in meal prep dinners": the meals taken out, and the ids put in. Undone when it's switched off before cooking. */
    had?: PlanEntry[]; got?: string[];
  };
  /** A combined cooking session that was started, so leaving the app doesn't lose the place. */
  prepRun?: PrepRun;
  /** Boxes made in the last session, for the reminder on My meals. */
  boxes?: { at: number; meals: { r: string; fridge: number; freezer: number }[] };
  /** App language picked in Settings; not set = the phone's language. */
  lang?: import('../i18n').Lang;
  prefs: Prefs;
};
