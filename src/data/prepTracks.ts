// How each prep-friendly dinner fits into one combined cooking session.
// Blocks point at the recipe's own steps, so the text, amounts and translations stay in one place.
// Chopping and plain rice are left out here: the plan does those once for all the meals.

/** hands = minutes you are busy; wait = minutes it then looks after itself. */
export type PrepBlock = {
  steps: number[];
  hands: number;
  wait?: number;
  /** oven temperature in °C while it waits; no oven = on the stove */
  oven?: number;
};
export type PrepTrack = {
  /** chopping, done first: [ingredient, how] */
  chop: [string, Cut][];
  /** raw meat to cut or season, done after all the vegetables: recipe steps */
  meat?: number[];
  /** plain rice comes from the one shared pot */
  rice?: boolean;
  blocks: PrepBlock[];
};
export type Cut = 'chop' | 'fine' | 'grate' | 'slice' | 'cubes1' | 'cubes2' | 'florets' | 'smash' | 'rounds' | 'wedges' | 'rinse';

export const PREP_TRACKS: Record<string, PrepTrack> = {
  turkey_chili: { chop: [['onion', 'chop'], ['bell_pepper', 'cubes1'], ['garlic', 'chop']], blocks: [{ steps: [1, 2, 3, 4, 5, 6], hands: 18, wait: 25 }, { steps: [7], hands: 1 }] },
  bean_chili: { chop: [['onion', 'chop'], ['garlic', 'chop'], ['sweet_potato', 'cubes1']], blocks: [{ steps: [1, 2, 3, 4], hands: 9, wait: 20 }, { steps: [5], hands: 1 }] },
  chili_con_carne: { chop: [['onion', 'chop'], ['bell_pepper', 'cubes1'], ['garlic', 'chop'], ['kidney_beans', 'rinse']], rice: true, blocks: [{ steps: [1, 2, 3, 4], hands: 16, wait: 25 }, { steps: [5], hands: 1 }] },
  curry: { chop: [['onion', 'fine'], ['garlic', 'grate'], ['ginger', 'grate']], rice: true, blocks: [{ steps: [2, 3, 4, 5], hands: 11, wait: 10 }, { steps: [6, 7], hands: 3 }] },
  chana_masala: { chop: [['onion', 'chop'], ['garlic', 'grate'], ['ginger', 'grate'], ['chickpeas', 'rinse']], rice: true, blocks: [{ steps: [2, 3, 4], hands: 9, wait: 12 }, { steps: [5, 6], hands: 3 }] },
  coconut_dal: { chop: [['onion', 'chop'], ['garlic', 'grate'], ['ginger', 'grate'], ['lentils', 'rinse']], rice: true, blocks: [{ steps: [2, 3, 4, 5], hands: 13, wait: 15 }, { steps: [6], hands: 2 }] },
  butter_chicken: { chop: [['onion', 'fine'], ['garlic', 'grate'], ['ginger', 'grate']], meat: [1], rice: true, blocks: [{ steps: [3, 4, 5, 6], hands: 15, wait: 8 }, { steps: [7], hands: 1, wait: 6 }, { steps: [8], hands: 1 }] },
  beef_keema: { chop: [['onion', 'fine'], ['garlic', 'grate'], ['ginger', 'grate']], rice: true, blocks: [{ steps: [2, 3, 4, 5, 6], hands: 23 }] },
  misir_wot: { chop: [['onion', 'fine'], ['garlic', 'grate'], ['ginger', 'grate'], ['lentils', 'rinse']], rice: true, blocks: [{ steps: [2, 3, 4], hands: 19, wait: 22 }, { steps: [5], hands: 1 }] },
  chicken_adobo: { chop: [['garlic', 'smash']], rice: true, blocks: [{ steps: [2, 3], hands: 12, wait: 20 }, { steps: [4], hands: 8 }] },
  teriyaki_chicken: { chop: [['garlic', 'grate'], ['ginger', 'grate'], ['broccoli', 'florets'], ['carrot', 'rounds']], meat: [1, 2], rice: true, blocks: [{ steps: [3, 4, 5], hands: 13 }] },
  beef_broccoli: { chop: [['garlic', 'grate'], ['ginger', 'grate'], ['broccoli', 'florets']], rice: true, blocks: [{ steps: [2, 3, 4, 5, 6, 7], hands: 15 }] },
  egg_roll_bowl: { chop: [['garlic', 'grate'], ['ginger', 'grate'], ['cabbage', 'slice'], ['carrot', 'grate']], blocks: [{ steps: [1, 2, 3, 4], hands: 15 }] },
  chickpea_sweet_potato_stew: { chop: [['onion', 'chop'], ['garlic', 'chop'], ['sweet_potato', 'cubes2']], blocks: [{ steps: [1, 2, 3, 4], hands: 13, wait: 20 }, { steps: [5], hands: 2 }] },
  beef_goulash: { chop: [['onion', 'chop'], ['bell_pepper', 'cubes1'], ['garlic', 'chop'], ['potato', 'cubes2']], blocks: [{ steps: [1, 2, 3, 4, 5], hands: 17, wait: 20 }, { steps: [6], hands: 1 }] },
  cabbage_roll_skillet: { chop: [['onion', 'chop'], ['garlic', 'chop'], ['cabbage', 'slice']], blocks: [{ steps: [1, 2, 3, 4], hands: 15, wait: 11 }, { steps: [5], hands: 3 }] },
  aloo_gobi: { chop: [['potato', 'cubes2'], ['cauliflower', 'florets'], ['onion', 'chop'], ['tomato', 'cubes1'], ['garlic', 'grate'], ['ginger', 'grate'], ['chickpeas', 'rinse']], blocks: [{ steps: [2, 3, 4], hands: 10, wait: 15 }, { steps: [5], hands: 1, wait: 5 }] },
  minestrone: { chop: [['onion', 'chop'], ['carrot', 'cubes1'], ['celery', 'chop'], ['garlic', 'chop'], ['zucchini', 'cubes1'], ['cannellini', 'rinse']], blocks: [{ steps: [1, 2, 3], hands: 16, wait: 10 }, { steps: [4], hands: 1, wait: 10 }, { steps: [5], hands: 2 }] },
  adasi: { chop: [['onion', 'chop'], ['garlic', 'chop'], ['lentils', 'rinse']], blocks: [{ steps: [1, 2, 3], hands: 16, wait: 18 }, { steps: [4, 5], hands: 3 }] },
  lentil_sloppy_joes: { chop: [['onion', 'fine'], ['bell_pepper', 'fine'], ['garlic', 'chop'], ['lentils', 'rinse']], blocks: [{ steps: [1, 2, 3], hands: 12, wait: 16 }, { steps: [4], hands: 1 }] },
  sheet_chicken: { chop: [['potato', 'wedges'], ['garlic', 'chop'], ['broccoli', 'florets']], blocks: [{ steps: [3, 4, 5], hands: 5, wait: 20, oven: 220 }, { steps: [7], hands: 2, wait: 15, oven: 220 }, { steps: [8], hands: 1 }] },
  fajitas: { chop: [['bell_pepper', 'slice'], ['onion', 'slice']], meat: [1], blocks: [{ steps: [3, 4], hands: 5, wait: 20, oven: 220 }, { steps: [5], hands: 1 }] },
  harissa_chicken_veg: { chop: [['carrot', 'wedges'], ['eggplant', 'cubes2'], ['red_onion', 'wedges']], meat: [1], blocks: [{ steps: [3], hands: 4, wait: 10, oven: 220 }, { steps: [4], hands: 2, wait: 25, oven: 220 }] },
  sheet_shawarma_chicken: { chop: [['garlic', 'fine'], ['cauliflower', 'florets'], ['red_onion', 'wedges']], meat: [1, 2], blocks: [{ steps: [3], hands: 2, wait: 27, oven: 220 }] },
  burrito_bowl: { chop: [['bell_pepper', 'slice'], ['onion', 'slice']], meat: [2], rice: true, blocks: [{ steps: [3, 4], hands: 13 }, { steps: [5, 6, 7], hands: 9 }] },
};
