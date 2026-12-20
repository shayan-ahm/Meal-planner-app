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

/** B = breakfast, L = lunch, D = dinner, S = snack. Used as a tag only. */
export type MealTag = 'B' | 'L' | 'D' | 'S';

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

/** r = recipe id, s = servings, at = when it was cooked (ms), for Variety. */
export type PlanEntry = { r: string; s: number; cooked?: boolean; at?: number };

/** Advanced: daily targets. 0 for carbs or fat = not tracked. meals = how many meals a day come from Mealset (1 to 3). */
export type Targets = { on: boolean; kcal: number; prot: number; carb: number; fat: number; meals: number };
/** Advanced: days before the same protein, cuisine or meal can come back. 0 = any time. */
export type Variety = { prot: number; cui: number; meal: number };
/** Advanced: size the person's own serving to hit their protein or calories (needs Daily targets). */
export type Portion = { on: boolean; by: 'prot' | 'kcal' };

export type Prefs = {
  units: 'metric' | 'imperial';
  diet: 'any' | 'pescatarian' | 'vegetarian' | 'vegan';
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
  /** "Use what I have": ingredient ids the person has at home. */
  fridge?: string[];
  /** "Plan my week": on, how many meals to have, and when it last ran (ms). */
  week?: { on: boolean; n: number; last: number };
  /** Advanced (Pro): daily targets, variety rules and portion sizing. */
  targets?: Targets;
  variety?: Variety;
  portion?: Portion;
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
  prefs: Prefs;
};
