// Meal prep's own form of recipe: the dinners that can be cooked together in one session.
// The normal recipes are not touched by any of this.
//
// Each dinner is described once; src/lib/prepPlan.ts fits 1 to 3 of them together.
// Every ingredient of the recipe ends up in exactly one place: chopped, set out, cooked with the
// shared rice, or kept for the day you eat (`fresh` in prep.ts).
//
// Amounts in the text are filled in for the servings being cooked:
//   {onion}        the recipe's amount: "4 onions"      {butter*0.5}  half of it
//   {=0.5 cup}     an amount written for 2 servings, scaled
//   {fridge}       the raw meat waits in the fridge; wash up

import { MORE_TRACKS } from './prepTracksMore';

export type Cut = 'small pieces' | 'finely chopped' | 'grated' | 'chopped' | 'thin strips' | 'small cubes' | 'cubes' | 'chunks' | 'small florets' | 'thin rounds' | 'thick sticks' | 'wedges' | 'thinly sliced' | 'smashed'
  | 'sliced' | 'thick slices' | 'strips' | 'halved' | 'trimmed' | 'torn' | 'like rice';
/** The size of each cut, said the same way everywhere. */
export const CUT_SIZE: Record<Cut, string> = {
  'small pieces': '1 cm (½ in)', 'finely chopped': '', grated: '', chopped: '', 'thin strips': '½ cm (¼ in)', 'small cubes': '1 cm (½ in)',
  cubes: '2 cm (¾ in)', chunks: '3 cm (1 in)', 'small florets': '3 cm (1 in)', 'thin rounds': '½ cm (¼ in)', 'thick sticks': '1.5 cm (½ in)', wedges: '2 cm (¾ in)', 'thinly sliced': 'if it isn’t already shredded', smashed: 'with the flat of a knife',
  sliced: '½ cm (¼ in)', 'thick slices': '1 cm (½ in)', strips: '1 cm (½ in)', halved: 'lengthwise', trimmed: 'cut off the ends', torn: 'without the thick stems', 'like rice': 'grated, or pulsed in a food processor',
};

/** [title, what to do, extra line for a big batch] */
export type PrepText = [string, string, string?];
export type PrepBlock = {
  steps: PrepText[];
  /** minutes you are busy, for 4 servings */
  hands: number;
  /** minutes it then looks after itself */
  wait?: number;
  /** a reminder while it waits */
  mind?: string;
  /** oven temperature in °C while it waits; no oven = on the stove */
  oven?: number;
  /** come back exactly when the wait is over, and what to do then ("Drain the pasta now") */
  due?: string;
  /** pans on the stove, if different from the track: while you're busy, and while something is in the oven (then 0) */
  pans?: number;
  waitPans?: number;
};
export type PrepTrack = {
  /** what we call it in the plan: "the chili" */
  short: string;
  /** cooked in: a big pot, a big frying pan, oven trays, a baking dish, or only a bowl */
  in: 'pot' | 'pan' | 'tray' | 'dish' | 'bowl';
  /** how many pans it keeps busy on the stove (1, or 0 for the oven and bowls) */
  pans?: number;
  /** the other things it needs, for the "You'll need" line */
  also?: string[];
  panNote?: 'oven-safe';
  trays?: number;
  /** minutes for `mix` or `meat` at 4 servings, when it's more than a quick job */
  prep?: number;
  /** most servings that still cook well in one go */
  max: number;
  chop: [string, Cut][];
  /** sauces to mix, then raw meat to cut or season: after the vegetables */
  mix?: PrepText & { 0: string };
  meat?: PrepText;
  /** plain rice comes from the one shared pot */
  rice?: boolean;
  blocks: PrepBlock[];
  /** something to add while packing the boxes */
  pack?: string;
  /** the day you eat it, after reheating */
  serve: string;
};

const LID = 'put the lid on slightly open';
const ROUNDS = 'Pan looks crowded? Cook the meat in 2 rounds, so it browns instead of steaming.';
const TRAYS = 'Use 2 trays with space between the pieces, and swap their shelves halfway.';
const STIR = 'Stir every 5 minutes or so';

export const PREP_TRACKS: Record<string, PrepTrack> = {
  turkey_chili: {
    short: 'chili', in: 'pot', max: 6,
    chop: [['onion', 'small pieces'], ['bell_pepper', 'small cubes'], ['garlic', 'chopped']],
    blocks: [{ hands: 21, wait: 25, mind: STIR, steps: [
      ['Brown the turkey', 'Heat {olive_oil} in a large pot on medium-high heat for 1 minute. Add {ground_turkey} and break it up. Cook 8 to 10 minutes, until no pink is left.'],
      ['Soften the vegetables', 'Add the onion and pepper. Cook 6 minutes, stirring, until soft.'],
      ['Toast the spices', 'Add the garlic, {chili_powder}, {cumin} and {=1 tsp} salt. Stir for 1 minute.'],
      ['Add beans and tomatoes', `Add the rinsed beans, {canned_tomato} and {=0.5 cup} water. When it bubbles, turn the heat to low and ${LID}.`],
    ] }, { hands: 1, steps: [['Taste the chili', 'Taste it and add salt if it needs it. Turn off the heat.']] }],
    serve: 'Top with the cheddar.',
  },
  bean_chili: {
    short: 'bean chili', in: 'pot', max: 8,
    chop: [['onion', 'small pieces'], ['garlic', 'chopped'], ['sweet_potato', 'small cubes']],
    blocks: [{ hands: 13, wait: 20, mind: STIR, steps: [
      ['Soften the onion', 'Heat {olive_oil} in a large pot on medium heat for 1 minute. Add the onion and cook 5 minutes, until soft.'],
      ['Toast the spices', 'Add the garlic, {chili_powder} and {cumin}. Stir for 1 minute.'],
      ['Add everything else', `Add the sweet potato, the rinsed beans, {canned_tomato}, {broth} and {=0.5 tsp} salt. When it bubbles, turn the heat to low and ${LID}.`],
    ] }, { hands: 1, steps: [['Check the bean chili', 'Poke a piece of sweet potato with a fork. Soft? Taste, add salt if needed and turn off the heat. Still hard? Give it 5 more minutes.']] }],
    serve: 'Good as it is, or with bread or rice.',
  },
  chili_con_carne: {
    short: 'beef chili', in: 'pot', max: 8, rice: true,
    chop: [['onion', 'small pieces'], ['bell_pepper', 'small cubes'], ['garlic', 'chopped']],
    blocks: [{ hands: 19, wait: 25, mind: STIR, steps: [
      ['Brown the beef', 'Put {ground_beef} in a large pot on medium-high heat and break it up. Cook 7 to 8 minutes, until no pink is left.'],
      ['Soften the vegetables', 'Add the onion and pepper. Cook 6 minutes, until soft.'],
      ['Toast the spices', 'Add the garlic, {tomato_paste}, {chili_powder}, {cumin}, {paprika} and {=1 tsp} salt. Stir for 1 to 2 minutes, until dark and fragrant.'],
      ['Add beans and tomatoes', `Add the rinsed beans, {canned_tomato} and {=0.75 cup} water. When it bubbles, turn the heat to low and ${LID}.`],
    ] }, { hands: 1, steps: [['Taste the beef chili', 'Taste it and add salt if it needs it. Turn off the heat.']] }],
    serve: 'Top with the cheddar and sour cream.',
  },
  curry: {
    short: 'chickpea curry', in: 'pot', max: 8, rice: true,
    chop: [['onion', 'finely chopped'], ['garlic', 'grated'], ['ginger', 'grated']],
    blocks: [{ hands: 13, wait: 10, mind: 'Stir it once or twice', steps: [
      ['Soften the onion', 'Heat {olive_oil} in a large pot on medium heat for 1 minute. Add the onion and cook 5 to 6 minutes, until soft.'],
      ['Fry the curry paste', 'Add the garlic, ginger and {curry_paste}. Stir for 1 minute, until it smells strong.'],
      ['Add coconut and chickpeas', 'Shake the coconut milk. Add {coconut_milk}, {broth}, the rinsed chickpeas and a pinch of salt. When it bubbles, turn the heat to low.'],
    ] }, { hands: 3, steps: [['Finish the chickpea curry', 'Stir in {spinach}, a handful at a time, until it wilts. Squeeze in the juice of {lime}. Taste, add salt if needed and turn off the heat.']] }],
    serve: 'Scatter the chopped cilantro on top.',
  },
  chana_masala: {
    short: 'chana masala', in: 'pot', max: 6, rice: true,
    chop: [['onion', 'small pieces'], ['garlic', 'grated'], ['ginger', 'grated']],
    blocks: [{ hands: 12, wait: 12, mind: 'Stir it once or twice', steps: [
      ['Soften the onion', 'Heat {olive_oil} in a large pot on medium heat for 1 minute. Add the onion and cook 6 to 7 minutes, until golden at the edges.'],
      ['Toast the spices', 'Add the garlic, ginger, {garam_masala} and {cumin}. Stir for 1 minute.'],
      ['Add tomatoes and chickpeas', 'Add {canned_tomato}, the rinsed chickpeas, {=0.5 cup} water and {=1 tsp} salt. When it bubbles, turn the heat to medium-low.'],
    ] }, { hands: 3, steps: [['Finish the chana masala', 'Mash a few spoonfuls of the chickpeas against the side of the pot to thicken the sauce. Stir in {spinach} until it wilts. Turn off the heat.']] }],
    serve: 'Scatter the chopped cilantro on top.',
  },
  coconut_dal: {
    short: 'dal', in: 'pot', max: 8, rice: true,
    chop: [['onion', 'small pieces'], ['garlic', 'grated'], ['ginger', 'grated']],
    blocks: [{ hands: 15, wait: 15, mind: 'Stir every 5 minutes, lentils like to stick', steps: [
      ['Soften the onion', 'Heat {olive_oil} in a large pot on medium heat for 1 minute. Add the onion and cook 5 to 6 minutes, until soft.'],
      ['Toast the spices', 'Add the garlic, ginger, {garam_masala} and {cumin}. Stir for 1 minute.'],
      ['Add lentils and coconut', 'Add the rinsed lentils, {canned_tomato}, {coconut_milk}, {=2 cup} water and {=0.5 tsp} salt. Bring to a boil (5 to 7 minutes), then turn the heat to low.'],
    ] }, { hands: 2, steps: [['Finish the dal', 'Stir in {spinach} until it wilts. Taste, add salt if needed and turn off the heat.']] }],
    serve: 'Stir in a splash of water if it has thickened.',
  },
  butter_chicken: {
    short: 'butter chicken', in: 'pan', max: 6, rice: true,
    chop: [['onion', 'finely chopped'], ['garlic', 'grated'], ['ginger', 'grated']],
    meat: ['Cut the chicken', 'Cut {chicken_thigh} into bite-size pieces, about 2.5 cm (1 in). Toss with {garam_masala*0.3334} and {=0.5 tsp} salt. {fridge}'],
    blocks: [{ hands: 25, wait: 14, mind: 'Stir it once or twice', steps: [
      ['Brown the chicken', 'Melt {butter*0.5} in a large, deep frying pan on medium-high heat. Brown the chicken 5 to 6 minutes, turning, then move it to a clean plate. It finishes cooking later.', ROUNDS],
      ['Soften the onion', 'Turn the heat to medium. Add {butter*0.5} and the onion. Cook 6 minutes, until soft and golden.'],
      ['Toast the spices', 'Add the garlic, ginger, {garam_masala*0.6667} and {chili_powder}. Stir for 1 minute.'],
      ['Simmer the sauce', `Add {canned_tomato} and {=0.5 tsp} salt, and put the chicken back with its juices. When it bubbles, turn the heat to medium-low and ${LID}.`],
    ] }, { hands: 2, steps: [['Finish the butter chicken', 'Cut the biggest piece of chicken: no pink inside, or 74°C (165°F). Turn off the heat and stir in {cream}. Taste and add salt if needed.']] }],
    serve: 'Scatter the chopped cilantro on top.',
  },
  beef_keema: {
    short: 'keema', in: 'pan', max: 6, rice: true,
    chop: [['onion', 'finely chopped'], ['garlic', 'grated'], ['ginger', 'grated']],
    blocks: [{ hands: 26, steps: [
      ['Soften the onion', 'Heat {olive_oil} in a large frying pan on medium heat for 1 minute. Add the onion and cook 6 minutes, until golden at the edges.'],
      ['Brown the beef', 'Turn the heat to medium-high. Add {ground_beef} and break it up. Cook 7 to 8 minutes, until no pink is left.'],
      ['Toast the spices', 'Add the garlic, ginger, {garam_masala} and {cumin}. Stir for 1 minute.'],
      ['Add tomatoes and peas', 'Add {canned_tomato}, {=3 tbsp} water and {=0.5 tsp} salt. Simmer 5 minutes, stirring now and then. Add {frozen_peas} and cook 3 minutes more. Turn off the heat.'],
    ] }],
    serve: 'Scatter the chopped cilantro on top.',
  },
  misir_wot: {
    short: 'misir wot', in: 'pot', max: 8, rice: true,
    chop: [['onion', 'finely chopped'], ['garlic', 'grated'], ['ginger', 'grated']],
    blocks: [{ hands: 21, wait: 22, mind: 'Stir every 5 minutes, lentils like to stick', steps: [
      ['Soften the onions', 'Put the onions in a dry large pot on medium heat. Cook 7 minutes, stirring, until soft and starting to colour.'],
      ['Bloom the spices', 'Add {olive_oil} and cook 3 minutes. Add {berbere}, the garlic and ginger and stir for 1 minute. Add {tomato_paste} and cook 2 minutes.'],
      ['Add the lentils', 'Add the rinsed lentils, {=2.5 cup} water and {=0.5 tsp} salt. Bring to a boil (5 to 7 minutes), then turn the heat to low.'],
    ] }, { hands: 1, steps: [['Check the misir wot', 'The lentils should be soft and thick. Add a splash of water if it is too thick. Taste, add salt if needed and turn off the heat.']] }],
    serve: 'Stir in a splash of water if it has thickened.',
  },
  chicken_adobo: {
    short: 'adobo', in: 'pan', max: 6, rice: true,
    chop: [['garlic', 'smashed']],
    blocks: [{ hands: 18, wait: 20, mind: 'Turn the chicken once, halfway', steps: [
      ['Brown the chicken', 'Pat {chicken_thigh} dry. Heat {olive_oil} in a large, deep frying pan on medium-high heat for 1 minute. Brown the chicken 4 minutes on each side. Add the garlic for the last minute.', ROUNDS],
      ['Add the adobo sauce', 'Add {soy_sauce}, {rice_vinegar}, {bay_leaves}, {brown_sugar}, {=1 tsp} cracked black pepper and {=0.5 cup} water. Let it bubble 2 minutes without stirring. Put the lid on and turn the heat to low.'],
    ] }, { hands: 9, steps: [['Thicken the adobo', 'Take the lid off and turn the heat to medium. Cook 6 to 8 minutes, until the sauce is glossy. Cut the thickest piece: no pink inside, or 74°C (165°F). Take out the bay leaves and turn off the heat.']] }],
    serve: 'Scatter the sliced green onions on top.',
  },
  teriyaki_chicken: {
    short: 'teriyaki chicken', in: 'pan', max: 6, rice: true,
    chop: [['garlic', 'grated'], ['ginger', 'grated'], ['broccoli', 'small florets'], ['carrot', 'thin rounds']],
    mix: ['Mix the teriyaki sauce', 'In a cup, mix {soy_sauce}, {honey}, {cornstarch}, {=0.33 cup} water, and the garlic and ginger you grated for the teriyaki.'],
    meat: ['Cut the chicken', 'Cut {chicken_thigh} into bite-size pieces, about 2.5 cm (1 in), and pat dry. {fridge}'],
    blocks: [{ hands: 20, steps: [
      ['Brown the chicken', 'Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Cook the chicken 7 to 8 minutes, turning, until browned on all sides.', ROUNDS],
      ['Steam the vegetables', 'Add the broccoli, carrot and {=3 tbsp} water. Put the lid on for 3 minutes, until the broccoli is bright green.'],
      ['Glaze it', 'Stir the sauce again and pour it in. Let it bubble 2 minutes, stirring, until thick and glossy. Cut a big piece of chicken: no pink inside. Turn off the heat.'],
    ] }],
    serve: 'Scatter the sliced green onions on top.',
  },
  beef_broccoli: {
    short: 'beef and broccoli', in: 'pan', max: 6, rice: true,
    chop: [['garlic', 'grated'], ['ginger', 'grated'], ['broccoli', 'small florets']],
    blocks: [{ hands: 17, steps: [
      ['Brown the beef', 'Heat a large frying pan on medium-high heat for 1 to 2 minutes. Add {ground_beef} and break it up. Cook 7 to 8 minutes, until no pink is left and it starts to brown.'],
      ['Add the broccoli', 'Stir in the garlic and ginger for 1 minute. Add the broccoli and {=3 tbsp} water. Put the lid on for 4 minutes, until the broccoli is bright green.'],
      ['Add the sauce', 'Add {soy_sauce} and {honey}. Stir for 1 minute, until everything is coated. Turn off the heat.'],
    ] }],
    serve: 'Scatter the sliced green onions on top.',
  },
  egg_roll_bowl: {
    short: 'egg roll bowl', in: 'pan', max: 6,
    chop: [['garlic', 'grated'], ['ginger', 'grated'], ['cabbage', 'thinly sliced'], ['carrot', 'grated']],
    blocks: [{ hands: 17, steps: [
      ['Brown the pork', 'Heat a large frying pan on medium-high heat for 1 to 2 minutes. Add {ground_pork} and break it up. Cook 7 to 8 minutes, until no pink is left.'],
      ['Add the vegetables', 'Stir in the garlic and ginger for 1 minute. Add the cabbage and carrot. Stir-fry 5 minutes, until soft but still a bit crunchy.', 'Add the cabbage in 2 lots. It shrinks fast.'],
      ['Season it', 'Stir in {soy_sauce} and {sesame_oil}. Turn off the heat.'],
    ] }],
    serve: 'Scatter the sliced green onions on top.',
  },
  chickpea_sweet_potato_stew: {
    short: 'chickpea stew', in: 'pot', max: 6,
    chop: [['onion', 'small pieces'], ['garlic', 'chopped'], ['sweet_potato', 'cubes']],
    blocks: [{ hands: 15, wait: 20, mind: 'Stir it now and then', steps: [
      ['Soften the onion', 'Heat {olive_oil} in a large pot on medium heat for 1 minute. Add the onion and cook 5 to 6 minutes, until soft.'],
      ['Toast the spices', 'Add the garlic, {cumin} and {paprika}. Stir for 1 minute.'],
      ['Add everything else', `Add the sweet potato, the rinsed chickpeas, {canned_tomato}, {broth} and {=0.5 tsp} salt. Bring to a boil (5 to 7 minutes), turn the heat to low and ${LID}.`],
    ] }, { hands: 2, steps: [['Finish the chickpea stew', 'Poke a piece of sweet potato: it should be soft. Stir in {spinach} until it wilts and squeeze in the juice of {lemon}. Taste, add salt if needed and turn off the heat.']] }],
    serve: 'Good as it is, or with bread.',
  },
  beef_goulash: {
    short: 'goulash', in: 'pot', max: 6,
    chop: [['onion', 'small pieces'], ['bell_pepper', 'small cubes'], ['garlic', 'chopped'], ['potato', 'cubes']],
    blocks: [{ hands: 21, wait: 20, mind: 'Stir it now and then', steps: [
      ['Brown the beef', 'Heat {olive_oil} in a large pot on medium-high heat for 1 minute. Add {ground_beef} and break it up. Cook 7 minutes, until no pink is left.'],
      ['Soften the vegetables', 'Add the onion and pepper. Cook 5 minutes, until soft. Add the garlic and {paprika} and stir for 1 minute.'],
      ['Add potatoes and tomatoes', `Add the potatoes, {canned_tomato}, {broth} and {=0.5 tsp} salt. Bring to a boil (5 to 7 minutes), turn the heat to low and ${LID}.`],
    ] }, { hands: 1, steps: [['Check the goulash', 'Poke a potato with a knife: it should be soft. Taste, add salt if needed and turn off the heat.']] }],
    serve: 'Top with a spoon of yogurt.',
  },
  cabbage_roll_skillet: {
    short: 'cabbage skillet', in: 'pan', max: 6,
    chop: [['onion', 'small pieces'], ['garlic', 'chopped'], ['cabbage', 'thinly sliced']],
    blocks: [{ hands: 18, wait: 12, mind: 'Stir it once or twice', steps: [
      ['Brown the beef and onion', 'Heat {olive_oil} in a large, deep frying pan on medium-high heat for 1 minute. Add {lean_ground_beef} and the onion. Cook 8 minutes, breaking it up, until browned.'],
      ['Add the flavour', 'Stir in the garlic, {paprika} and {tomato_paste} for 1 minute.'],
      ['Add the cabbage', 'Add the cabbage and {=0.5 tsp} salt. Stir 4 to 5 minutes, until it starts to wilt. Add {canned_tomato} and {broth}, put the lid on and turn the heat to medium-low.', 'Add the cabbage in 2 lots. It shrinks fast.'],
    ] }, { hands: 2, steps: [['Finish the cabbage skillet', 'The cabbage should be tender. If it looks watery, cook 2 minutes with the lid off. Taste, add salt if needed and turn off the heat.']] }],
    serve: 'Top with a spoon of yogurt and chopped parsley.',
  },
  aloo_gobi: {
    short: 'aloo gobi', in: 'pot', max: 6,
    chop: [['onion', 'small pieces'], ['tomato', 'small cubes'], ['garlic', 'grated'], ['ginger', 'grated'], ['potato', 'cubes'], ['cauliflower', 'small florets']],
    blocks: [{ hands: 12, wait: 16, mind: 'Stir it twice', steps: [
      ['Soften the onion', 'Heat {olive_oil} in a large pot on medium heat for 1 minute. Add {cumin} and stir 30 seconds. Add the onion and cook 6 minutes, until soft.'],
      ['Toast the spices', 'Add the garlic, ginger and {garam_masala}. Stir for 1 minute.'],
      ['Steam the vegetables', 'Add the potatoes, cauliflower, tomato, {=1 tsp} salt and {=4 tbsp} water. Stir well, put the lid on and turn the heat to medium-low.'],
    ] }, { hands: 1, wait: 6, steps: [['Add chickpeas and peas', 'Stir the rinsed chickpeas and {frozen_peas} into the aloo gobi. Put the lid back on.']] },
    { hands: 1, steps: [['Check the aloo gobi', 'Poke a potato: it should be soft. Taste, add salt if needed and turn off the heat.']] }],
    serve: 'Eat with warm pita and chopped cilantro.',
  },
  minestrone: {
    short: 'minestrone', in: 'pot', max: 4,
    chop: [['onion', 'small pieces'], ['carrot', 'small cubes'], ['celery', 'small pieces'], ['garlic', 'chopped'], ['zucchini', 'small cubes']],
    blocks: [{ hands: 19, wait: 10, steps: [
      ['Soften the vegetables', 'Heat {olive_oil} in a large pot on medium heat for 1 minute. Add the onion, carrots and celery (not the zucchini yet). Cook 9 minutes, until starting to soften.'],
      ['Add tomatoes and broth', 'Stir in the garlic and {italian_seasoning} for 1 minute. Add {canned_tomato}, {broth} and {=1 tsp} salt. Bring to a boil (6 to 8 minutes), then turn the heat to medium-low.'],
    ] }, { hands: 2, wait: 10, mind: 'Stir it now and then so the pasta doesn’t stick', steps: [['Add beans and pasta', 'Add the zucchini, the rinsed beans and {pasta} (small shapes) to the minestrone. Keep it bubbling gently.']] },
    { hands: 2, steps: [['Finish the minestrone', 'The pasta should be just tender. Stir in {spinach} until it wilts. Taste, add salt and pepper and turn off the heat.']] }],
    serve: 'Stir in a splash of water: the pasta drinks up the broth.',
  },
  adasi: {
    short: 'lentil soup', in: 'pot', max: 6,
    chop: [['onion', 'small pieces'], ['garlic', 'chopped']],
    blocks: [{ hands: 19, wait: 18, mind: 'Stir every 5 minutes, lentils like to stick', steps: [
      ['Brown the onion', 'Heat {olive_oil} in a large pot on medium heat for 1 minute. Add the onion and cook 9 to 10 minutes, until golden.'],
      ['Add the lentils', 'Stir in the garlic, {turmeric} and {cumin} for 1 minute. Add the rinsed lentils, {broth}, {=1 cup} water and {=0.5 tsp} salt. Bring to a boil (6 to 8 minutes), then turn the heat to low.'],
    ] }, { hands: 3, steps: [['Finish the lentil soup', 'Mash some of the lentils with a spoon to thicken it. Squeeze in the juice of {lemon*0.5} and keep the rest for serving. Taste, add salt if needed and turn off the heat.']] }],
    serve: 'Add a squeeze of lemon and eat with warm pita.',
  },
  lentil_sloppy_joes: {
    short: 'sloppy joes', in: 'pot', max: 8,
    chop: [['onion', 'finely chopped'], ['bell_pepper', 'finely chopped'], ['garlic', 'chopped']],
    blocks: [{ hands: 14, wait: 17, mind: 'Stir every 5 minutes, lentils like to stick', steps: [
      ['Soften the vegetables', 'Heat {olive_oil} in a large pot on medium heat for 1 minute. Add the onion and pepper and cook 7 minutes, until soft.'],
      ['Add the spices', 'Stir in the garlic, {tomato_paste}, {paprika} and {chili_powder} for 1 minute.'],
      ['Add the lentils', 'Add the rinsed lentils, {canned_tomato}, {soy_sauce}, {maple}, {mustard} and {=1.5 cup} water. When it bubbles, turn the heat to low.'],
    ] }, { hands: 1, steps: [['Finish the sloppy joes', 'The lentils should be soft and saucy. Add {=0.5 tsp} salt and a pinch of pepper, taste, and turn off the heat.']] }],
    serve: 'Pile onto toasted buns and top with the cabbage.',
  },
  sheet_chicken: {
    short: 'lemon chicken', in: 'tray', max: 6,
    chop: [['potato', 'chunks'], ['garlic', 'chopped'], ['broccoli', 'small florets']],
    blocks: [{ hands: 6, wait: 20, oven: 220, steps: [
      ['Fill the trays', 'Put {chicken_thigh} and the potatoes on oven trays. Add {olive_oil}, the garlic, {=1 tsp} salt and a pinch of pepper. Toss with your hands, spread out in one layer and wash your hands. Put the trays in the oven.', TRAYS],
    ] }, { hands: 3, wait: 15, oven: 220, steps: [['Add the broccoli', 'Take the lemon chicken out. Add the broccoli, toss it in the oil on the trays and put them back in the oven.']] },
    { hands: 2, steps: [['Check the lemon chicken', 'Take the trays out. Cut the thickest piece of chicken: no pink inside, or 74°C (165°F).']] }],
    serve: 'Squeeze over some lemon.',
  },
  fajitas: {
    short: 'fajitas', in: 'tray', max: 6,
    chop: [['bell_pepper', 'thin strips'], ['onion', 'thin strips']],
    meat: ['Cut the chicken', 'Cut {chicken_breast} into thin strips, about 1 cm (½ in) wide. {fridge}'],
    blocks: [{ hands: 6, wait: 20, oven: 220, mind: 'Stir the trays once, halfway', steps: [
      ['Fill the trays', 'Put the chicken strips, peppers and onion on oven trays. Add {olive_oil}, {chili_powder}, {cumin} and {=1 tsp} salt. Toss with your hands, spread out in one layer and wash your hands. Put the trays in the oven.', TRAYS],
    ] }, { hands: 2, steps: [['Check the fajitas', 'Take the trays out. Cut a thick piece of chicken: no pink inside, or 74°C (165°F).']] }],
    serve: 'Fill warm tortillas and add salsa and a squeeze of lime.',
  },
  harissa_chicken_veg: {
    short: 'harissa chicken', in: 'tray', max: 6,
    chop: [['carrot', 'thick sticks'], ['eggplant', 'cubes'], ['red_onion', 'wedges']],
    meat: ['Coat the chicken', 'Mix {harissa} with {olive_oil*0.3334}, the juice of {lemon*0.5} and {=0.5 tsp} salt. Coat {chicken_thigh} in it. {fridge}'],
    blocks: [{ hands: 5, wait: 10, oven: 220, steps: [
      ['Start the vegetables', 'Put the carrots, eggplant and red onion on oven trays. Toss with {olive_oil*0.6667}, {cumin} and {=0.5 tsp} salt. Spread out and put the trays in the oven.', TRAYS],
    ] }, { hands: 3, wait: 25, oven: 220, steps: [['Add the harissa chicken', 'Take the trays out. Push the vegetables to the sides, put the harissa chicken in the middle and put them back in the oven. Wash your hands.']] },
    { hands: 2, steps: [['Check the harissa chicken', 'Take the trays out. Cut the thickest piece of chicken: no pink inside, or 74°C (165°F).']] }],
    serve: 'Squeeze over some lemon and scatter with chopped parsley.',
  },
  sheet_shawarma_chicken: {
    short: 'shawarma', in: 'tray', max: 6,
    chop: [['garlic', 'finely chopped'], ['cauliflower', 'small florets'], ['red_onion', 'wedges']],
    meat: ['Spice the chicken', 'In a big bowl, mix {olive_oil*0.6667}, the juice of {lemon*0.6667}, the garlic you chopped for the shawarma, {cumin}, {paprika}, {turmeric} and {=1 tsp} salt. Cut {chicken_thigh} into strips about 3 cm (1 in) wide. Toss the chicken, cauliflower and red onion in the bowl. {fridge}'],
    blocks: [{ hands: 4, wait: 27, oven: 220, mind: 'Turn everything once, halfway', steps: [
      ['Fill the trays', 'Spread the shawarma chicken and vegetables on oven trays in one layer. Put the trays in the oven and wash your hands.', TRAYS],
    ] }, { hands: 2, steps: [['Check the shawarma', 'Take the trays out. Cut a thick piece of chicken: no pink inside, or 74°C (165°F).']] }],
    serve: 'Mix the tahini with lemon juice, a pinch of salt and a little cold water until smooth. Add chopped cucumber, tomato and parsley.',
  },
  burrito_bowl: {
    short: 'burrito bowls', in: 'pan', max: 6, rice: true,
    chop: [['bell_pepper', 'thin strips'], ['onion', 'thin strips']],
    meat: ['Season the chicken', 'Rub {chicken_breast} all over with {chili_powder} and {=0.5 tsp} salt. {fridge}'],
    blocks: [{ hands: 17, steps: [
      ['Cook the chicken', 'Heat {olive_oil*0.5} in a large frying pan on medium-high heat for 1 minute. Cook the chicken 6 minutes without moving it. Flip and cook 6 minutes more. Cut the thickest part: no pink inside, or 74°C (165°F). Move it to a clean board to rest.', ROUNDS],
    ] }, { hands: 10, steps: [
      ['Cook peppers and onion', 'Put {olive_oil*0.5} in the pan you cooked the chicken in, on medium heat. Cook the pepper and onion 6 minutes, until soft.'],
      ['Warm the beans', 'Stir the rinsed beans into the peppers for 2 minutes. Turn off the heat and slice the chicken.'],
    ] }],
    serve: 'Squeeze over the lime. Add avocado and chopped cilantro.',
  },
  ...MORE_TRACKS,
};
