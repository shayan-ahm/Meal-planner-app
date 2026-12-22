// More dinners in their meal prep form. Same rules as prepTracks.ts, which explains the format.
import type { PrepText, PrepTrack } from './prepTracks';

const LID = 'put the lid on slightly open';
const ROUNDS = 'Pan looks crowded? Cook the meat in 2 rounds, so it browns instead of steaming.';
const ROUNDS2 = 'Pan looks crowded? Fry it in 2 rounds, so it turns golden.';
const TRAYS = 'Use 2 trays with space between the pieces, and swap their shelves halfway.';
const STIR = 'Stir every 5 minutes or so';
const LENTILS = 'Stir every 5 minutes, lentils like to stick';
const LIDON = 'Leave the lid on';
const JAR = 'Keep it in a small jar in the fridge.';
const SAFE = 'no pink inside, or 74°C (165°F)';

/** Pasta: the water heats while the sauce is made, the pasta boils while the sauce simmers. */
const WATER: PrepText = ['Put the pasta water on', 'Fill a large pot with water and add 1 tbsp salt. Put the lid on and turn the heat to high. It comes to a boil during the next steps.'];
const PASTA: PrepText = ['Cook the pasta', 'When the water boils, add {pasta} and stir. Put the lid back only halfway.'];
const DRAIN = 'Drain the pasta now, so it doesn’t go soft.';
const PASTA_POT = ['a large pot for the pasta'];

export const MORE_TRACKS: Record<string, PrepTrack> = {
  /* ----- Stews, soups and curries ----- */
  tofu_tikka: {
    short: 'tofu tikka', in: 'pan', max: 4, rice: true,
    chop: [['onion', 'small pieces'], ['garlic', 'grated'], ['ginger', 'grated']],
    mix: ['Cut the tofu', 'Press {tofu} dry between clean towels, then cut it into 2 cm (¾ in) cubes.'],
    blocks: [{ hands: 25, wait: 8, mind: 'Stir it once or twice', steps: [
      ['Fry the tofu', 'Heat {olive_oil*0.5} in a large, deep frying pan on medium-high heat for 1 minute. Fry the tofu 8 minutes, turning, until golden. Move it to a plate.', ROUNDS2],
      ['Soften the onion', 'Turn the heat to medium. Add {olive_oil*0.5} and the onion. Cook 5 minutes, until soft.'],
      ['Toast the spices', 'Add the garlic, ginger and {garam_masala}. Stir for 1 minute.'],
      ['Simmer the sauce', 'Add {canned_tomato}, {coconut_milk} and {=0.5 tsp} salt. When it bubbles, turn the heat to medium-low.'],
    ] }, { hands: 3, steps: [['Finish the tofu tikka', 'Stir in the tofu and {spinach} until the spinach wilts. Taste, add salt if needed and turn off the heat.']] }],
    serve: 'Good as it is, with its rice.',
  },
  eggplant_chickpea_stew: {
    short: 'eggplant stew', in: 'pot', pans: 2, also: ['a pot for the quinoa'], max: 4,
    chop: [['eggplant', 'cubes'], ['onion', 'small pieces'], ['garlic', 'chopped']],
    blocks: [{ hands: 22, wait: 15, mind: 'Stir the stew once or twice. Leave the lid on the quinoa', steps: [
      ['Brown the eggplant', 'Heat {olive_oil} in a large pot on medium-high heat for 1 minute. Add the eggplant and a pinch of salt. Cook 8 minutes, stirring, until soft and browned.'],
      ['Soften the onion', 'Add the onion and cook 4 minutes. Add the garlic, {cumin} and {paprika} and stir for 1 minute.'],
      ['Add tomatoes and chickpeas', `Add {canned_tomato}, the rinsed chickpeas and {=0.5 cup} water. When it bubbles, turn the heat to low and ${LID}.`],
      ['Start the quinoa', 'Put the rinsed quinoa in another pot with {=1 cup} water and a pinch of salt. Bring to a boil (4 to 6 minutes), put the lid on and turn the heat to low.'],
    ] }, { hands: 3, steps: [['Finish the eggplant stew', 'Turn off the quinoa and leave its lid on. Stir {spinach} into the stew until it wilts. Add {=0.5 tsp} salt and a pinch of pepper, taste, and turn off the heat.']] }],
    serve: 'Good as it is, with its quinoa.',
  },
  palak_paneer: {
    short: 'palak paneer', in: 'pan', max: 4, rice: true,
    chop: [['onion', 'small pieces'], ['tomato', 'small pieces'], ['garlic', 'grated'], ['ginger', 'grated']],
    mix: ['Cut the paneer', 'Cut {paneer} into 2 cm (¾ in) cubes.'],
    blocks: [{ hands: 25, steps: [
      ['Fry the paneer', 'Heat {olive_oil*0.6667} in a large, deep frying pan on medium-high heat for 1 minute. Fry the paneer 4 to 5 minutes, turning, until golden on a few sides. Move it to a plate.'],
      ['Soften the onion', 'Turn the heat to medium. Add {olive_oil*0.3333} and the onion. Cook 6 minutes, until soft.'],
      ['Toast the spices', 'Add the garlic, ginger, {cumin} and {garam_masala}. Stir for 1 minute. Add the tomato and cook 3 minutes, until soft.'],
      ['Wilt the spinach', 'Add {spinach} a handful at a time with {=4 tbsp} water, stirring about 4 minutes until it all wilts. Mash it with a potato masher, or blend it smooth.'],
      ['Finish the palak paneer', 'Stir in {cream}, the paneer and {=0.5 tsp} salt. Heat 2 minutes, taste, and turn off the heat.'],
    ] }],
    serve: 'Good as it is, with its rice.',
  },
  khoresh_bademjan: {
    short: 'khoresh bademjan', in: 'pot', max: 6, rice: true,
    chop: [['eggplant', 'thick sticks'], ['onion', 'small pieces'], ['tomato', 'wedges']],
    mix: ['Steep the saffron', 'Crush {saffron} between your fingers into a cup. Add {=2 tbsp} hot water and leave it.'],
    meat: ['Cut the chicken', 'Cut {chicken_thigh} into large pieces, about 5 cm (2 in). {fridge}'],
    blocks: [{ hands: 24, wait: 15, steps: [
      ['Brown the eggplant', 'Heat {olive_oil*0.6667} in a large pot on medium-high heat for 1 minute. Fry the eggplant with a pinch of salt 6 to 7 minutes, turning, until golden. Move it to a plate.', ROUNDS2],
      ['Cook the onion', 'Turn the heat to medium. Add {olive_oil*0.3333} and the onion. Cook 6 minutes, until golden.'],
      ['Add the chicken', 'Add the chicken and {turmeric}. Cook 4 minutes, turning.'],
      ['Simmer the stew', 'Add {canned_tomato}, {=1 cup} water and {=0.5 tsp} salt. When it bubbles, put the lid on and turn the heat to low.'],
    ] }, { hands: 2, wait: 10, steps: [['Add eggplant and tomato', 'Lay the eggplant and the tomato on top. Add the saffron water and the juice of {lime}. Put the lid back on.']] },
    { hands: 1, steps: [['Check the khoresh bademjan', `Cut a big piece of chicken: ${SAFE}. Taste, add salt if needed and turn off the heat.`]] }],
    pack: 'Stir {butter} into its rice while it’s hot.',
    serve: 'Good as it is, with its rice.',
  },
  ghormeh_sabzi: {
    short: 'ghormeh sabzi', in: 'pot', also: ['a large frying pan'], max: 6, rice: true,
    chop: [['onion', 'small pieces'], ['parsley', 'finely chopped'], ['cilantro', 'finely chopped'], ['green_onion', 'finely chopped']],
    meat: ['Cut the beef', 'Cut {stew_beef} into 2.5 cm (1 in) cubes and pat them dry. {fridge}'],
    blocks: [{ hands: 22, wait: 60, mind: 'On low, with the lid on', steps: [
      ['Cook the onion', 'Heat {olive_oil*0.3333} in a large pot on medium heat for 1 minute. Add the onion and cook 8 minutes, until golden.'],
      ['Brown the beef', 'Add the beef and {turmeric}. Cook 6 to 7 minutes, turning, until browned.'],
      ['Simmer the beef', 'Add {=3 cup} water and {=0.5 tsp} salt. Bring to a boil (5 to 7 minutes), put the lid on and turn the heat to low.'],
    ] }, { hands: 19, wait: 45, pans: 2, waitPans: 1, mind: 'Stir it now and then. Add a splash of water if it gets thick', steps: [
      ['Fry the herbs', 'Heat {olive_oil*0.6667} in a large frying pan on medium-low heat for 1 minute. Fry the parsley, cilantro and green onions 12 to 15 minutes, stirring often, until dark green. Stir in {fenugreek} for the last minute.'],
      ['Add the herbs and beans', 'Stir the fried herbs into the beef. Pierce {dried_lime} with a knife and add them with the rinsed beans. Put the lid back on.'],
    ] }, { hands: 2, steps: [['Finish the ghormeh sabzi', 'The beef should be very tender. Press the limes against the pot to get their juice out, then take them out. Taste, add salt if needed and turn off the heat.']] }],
    pack: 'Stir {butter} into its rice while it’s hot.',
    serve: 'Good as it is, with its rice.',
  },
  zereshk_polo: {
    short: 'zereshk polo', in: 'pot', also: ['a small frying pan'], max: 6, rice: true,
    chop: [['onion', 'sliced'], ['pistachios', 'chopped']],
    mix: ['Steep the saffron', 'Crush {saffron} between your fingers into a cup. Add {=3 tbsp} hot water and leave it.'],
    blocks: [{ hands: 19, wait: 30, mind: 'On low, with the lid on', steps: [
      ['Cook the onion', 'Heat {olive_oil} in a large pot on medium heat for 1 minute. Add the onion and cook 8 minutes, until golden.'],
      ['Add the chicken', 'Add {chicken_thigh}, {turmeric} and {=0.5 tsp} salt. Cook 5 minutes, turning. Stir in {tomato_paste} for 1 minute.'],
      ['Simmer the chicken', 'Add {=1 cup} water and a third of the saffron water. When it bubbles, put the lid on and turn the heat to low.'],
    ] }, { hands: 6, pans: 2, steps: [
      ['Check the chicken', `Cut the thickest piece: ${SAFE}. Taste the sauce, add salt if needed and turn off the heat.`],
      ['Warm the barberries', 'Rinse {barberries} in a sieve. Melt {butter*0.5} in a small pan on low heat for 1 minute. Add the barberries and {sugar} and stir 1 to 2 minutes, until they shine. Take them off right away, they burn fast.'],
    ] }],
    pack: 'Stir {butter*0.5} and the rest of the saffron water into its rice. Put the barberries and pistachios on top.',
    serve: 'Good as it is, with its rice.',
  },
  sausage_bean_kale_soup: {
    short: 'sausage soup', in: 'pot', max: 6,
    chop: [['onion', 'small pieces'], ['carrot', 'small cubes'], ['celery', 'small pieces'], ['garlic', 'chopped'], ['kale', 'torn']],
    meat: ['Slice the sausages', 'Slice {chicken_sausage} into coins about 1 cm (½ in) thick. If they are raw and too soft to slice, squeeze the meat out in small pieces. {fridge}'],
    blocks: [{ hands: 20, wait: 10, mind: 'Stir it once', steps: [
      ['Brown the sausage', 'Heat {olive_oil} in a large pot on medium-high heat for 1 minute. Brown the sausage 5 minutes, then move it to a plate.'],
      ['Soften the vegetables', 'Add the onion, carrots, celery and a pinch of salt. Cook 6 minutes, until soft. Stir in the garlic and {italian_seasoning} for 1 minute.'],
      ['Add broth and beans', 'Add {broth} and the rinsed beans. Mash a few spoonfuls of beans against the side of the pot. Bring to a boil (5 to 7 minutes), then turn the heat to low.'],
    ] }, { hands: 6, steps: [['Finish the sausage soup', 'Add the sausage and kale. Cook 4 to 5 minutes, until the kale is tender and the sausage has no pink inside. Squeeze in the juice of {lemon}. Taste, add salt if needed and turn off the heat.']] }],
    serve: 'Top with the parmesan.',
  },
  lamb_tagine: {
    short: 'lamb tagine', in: 'pot', also: ['a pot for the couscous'], max: 6,
    chop: [['onion', 'small pieces'], ['garlic', 'grated'], ['ginger', 'grated']],
    meat: ['Cut the lamb', 'Cut {lamb_shoulder} into 3 cm (1¼ in) cubes and season with {=0.5 tsp} salt. {fridge}'],
    blocks: [{ hands: 21, wait: 75, mind: 'On low, with the lid on', steps: [
      ['Brown the lamb', 'Heat {olive_oil} in a large pot on medium-high heat for 1 minute. Brown the lamb in 2 rounds, 4 minutes each, turning. Move it to a plate.'],
      ['Soften the onion', 'Turn the heat to medium. Add the onion and cook 5 minutes. Add the garlic, ginger, {cumin}, {cinnamon} and {turmeric} and stir for 1 minute.'],
      ['Simmer the tagine', 'Put the lamb back with {canned_tomato} and {broth}. Bring to a boil (3 to 5 minutes), put the lid on and turn the heat to low.'],
    ] }, { hands: 1, wait: 20, mind: 'Lid off, stir it now and then', steps: [['Add the apricots', 'Stir {dried_apricots} and {honey} into the tagine. Leave the lid off so the sauce thickens.']] },
    { hands: 11, pans: 2, steps: [
      ['Make the couscous', 'Bring {=1 cup} water and {=0.25 tsp} salt to a boil in a pot (3 to 4 minutes). Stir in {couscous}, put the lid on, turn off the heat and leave it 5 minutes. Fluff it with a fork.'],
      ['Finish the tagine', 'The lamb should be very tender. Taste, add salt if needed and turn off the heat.'],
    ] }],
    serve: 'Scatter the chopped cilantro on top.',
  },
  coconut_soup: {
    short: 'coconut soup', in: 'pot', max: 6,
    chop: [['mushrooms', 'sliced'], ['ginger', 'sliced']],
    meat: ['Slice the chicken', 'Slice {chicken_breast} into thin strips, about ½ cm (¼ in) wide. {fridge}'],
    blocks: [{ hands: 9, wait: 10, steps: [
      ['Heat the broth', 'Put {broth}, {curry_paste} and the ginger in a large pot. Whisk until smooth and bring to a boil (5 to 7 minutes).'],
      ['Add chicken and mushrooms', 'Add the chicken and mushrooms. When it bubbles again, turn the heat to low.'],
    ] }, { hands: 4, steps: [['Finish the coconut soup', 'The chicken should be white all the way through. Add {coconut_milk} and heat 2 to 3 minutes without boiling. Turn off the heat, squeeze in the juice of {lime} and add {=0.5 tsp} salt. Taste.']] }],
    serve: 'Scatter the chopped cilantro on top.',
  },
  chicken_soup: {
    short: 'chicken soup', in: 'pot', max: 4,
    chop: [['onion', 'small pieces'], ['carrot', 'thick slices'], ['garlic', 'chopped']],
    blocks: [{ hands: 17, wait: 15, steps: [
      ['Soften the vegetables', 'Heat {olive_oil} in a large pot on medium heat for 1 minute. Add the onion and carrots and cook 5 minutes. Add the garlic and stir for 1 minute.'],
      ['Add broth and chicken', 'Add {broth} and {chicken_breast}, whole. Bring to a boil (8 to 10 minutes), then turn the heat to low.'],
    ] }, { hands: 4, wait: 9, mind: 'Stir it now and then so the pasta doesn’t stick', due: 'The pasta is done. Turn off the heat.', steps: [['Take the chicken out', `Move the chicken to a clean board. Cut the thickest part: ${SAFE}. Add {pasta} to the soup, then shred the chicken with 2 forks.`]] },
    { hands: 3, steps: [['Finish the chicken soup', 'Stir in the chicken and {spinach} until it wilts. Squeeze in the juice of {lemon}. Taste, add salt and pepper and turn off the heat.']] }],
    serve: 'Stir in a splash of water: the pasta drinks up the broth.',
  },
  tofu_coconut_curry_keto: {
    short: 'coconut tofu curry', in: 'pan', max: 4,
    chop: [['garlic', 'grated'], ['ginger', 'grated']],
    mix: ['Cut the tofu', 'Press {tofu} dry between clean towels, then cut it into 2 cm (¾ in) cubes.'],
    blocks: [{ hands: 24, steps: [
      ['Fry the tofu', 'Heat {olive_oil} in a large, deep frying pan on medium-high heat for 1 minute. Fry the tofu 8 minutes, turning, until golden.', ROUNDS2],
      ['Add the curry paste', 'Add the garlic, ginger and {curry_paste}. Stir for 1 minute.'],
      ['Simmer the curry', 'Add {coconut_milk} and {=0.25 cup} water. Simmer 5 minutes.'],
      ['Finish the coconut tofu curry', 'Stir in {spinach} a handful at a time until it wilts, about 2 minutes. Add the juice of {lime} and {=0.5 tsp} salt. Turn off the heat.'],
    ] }],
    serve: 'Good as it is, or with rice.',
  },
  green_curry: {
    short: 'green curry', in: 'pan', max: 4, rice: true,
    chop: [['bell_pepper', 'strips'], ['zucchini', 'thick slices'], ['green_beans', 'trimmed']],
    mix: ['Cut the tofu', 'Press {tofu} dry between clean towels, then cut it into 2 cm (¾ in) cubes.'],
    blocks: [{ hands: 28, steps: [
      ['Fry the tofu', 'Heat {olive_oil} in a large, deep frying pan on medium-high heat for 1 minute. Fry the tofu 7 to 8 minutes, turning, until golden. Move it to a plate.', ROUNDS2],
      ['Make the sauce', 'Turn the heat to medium. Stir {green_curry_paste} in the pan for 1 minute. Add {coconut_milk}, {broth}, {brown_sugar} and {soy_sauce}. Bring to a gentle bubble (3 to 4 minutes).'],
      ['Cook the vegetables', 'Add the green beans and cook 3 minutes. Add the pepper and zucchini and cook 3 to 4 minutes, until just tender.'],
      ['Finish the green curry', 'Put the tofu back and squeeze in the juice of {lime*0.5}. Taste and turn off the heat.'],
    ] }],
    serve: 'Tear over the basil and squeeze over some lime.',
  },
  green_curry_cauli_rice: {
    short: 'green chicken curry', in: 'pot', also: ['a large frying pan'], max: 4,
    chop: [['bell_pepper', 'strips'], ['green_beans', 'trimmed'], ['cauliflower', 'like rice']],
    meat: ['Cut the chicken', 'Cut {chicken_thigh} into bite-size pieces, about 2.5 cm (1 in). {fridge}'],
    blocks: [{ hands: 8, wait: 8, mind: 'Stir it once', steps: [
      ['Fry the curry paste', 'Heat {olive_oil*0.6667} in a large pot on medium heat for 1 minute. Stir {green_curry_paste} in it for 1 minute, until it smells strong.'],
      ['Add coconut and chicken', 'Add {coconut_milk} and stir until smooth. Add the chicken. When it bubbles (3 to 4 minutes), turn the heat to medium-low.'],
    ] }, { hands: 14, pans: 2, steps: [
      ['Add the vegetables', 'Stir the pepper and green beans into the curry. Let it bubble gently for 5 minutes, while you do the next step.'],
      ['Cook the cauliflower rice', 'Heat {olive_oil*0.3333} in a large frying pan on medium-high heat for 1 minute. Cook the cauliflower with a pinch of salt 4 to 5 minutes, stirring, until tender. Turn off the heat.'],
      ['Finish the green chicken curry', `Cut a big piece of chicken: ${SAFE}. Stir in {fish_sauce} and the juice of {lime*0.5}. Taste and turn off the heat.`],
    ] }],
    serve: 'Tear over the basil and squeeze over some lime.',
  },
  broccoli_cheddar_soup: {
    short: 'broccoli soup', in: 'pot', max: 6,
    chop: [['onion', 'small pieces'], ['garlic', 'chopped'], ['potato', 'small cubes'], ['broccoli', 'small florets']],
    blocks: [{ hands: 14, wait: 15, mind: 'Low heat, with the lid on', steps: [
      ['Soften the onion', 'Melt {butter} in a large pot on medium heat. Add the onion and cook 5 minutes, until soft. Add the garlic and stir for 1 minute.'],
      ['Add the vegetables', 'Add the potatoes, broccoli and {broth}. Bring to a boil (5 to 7 minutes), put the lid on and turn the heat to low.'],
    ] }, { hands: 6, steps: [['Finish the broccoli soup', 'Mash about half the soup in the pot, so it’s thick but chunky. On low heat, stir in {milk}, then {cheddar} a handful at a time, about 3 minutes. Don’t let it boil. Taste, add salt and pepper and turn off the heat.']] }],
    serve: 'Warm it gently, without boiling.',
  },
  tomato_soup_grilled_cheese: {
    short: 'tomato soup', in: 'pot', max: 6,
    chop: [['onion', 'small pieces'], ['garlic', 'chopped']],
    blocks: [{ hands: 11, wait: 15, mind: 'Stir it once or twice', steps: [
      ['Soften the onion', 'Melt {butter*0.3334} in a large pot on medium heat. Add the onion and cook 6 minutes, until soft. Add the garlic and stir for 1 minute.'],
      ['Add the tomatoes', 'Add {canned_tomato}, {broth} and {=0.5 tsp} salt. When it bubbles, turn the heat to medium-low.'],
    ] }, { hands: 5, steps: [['Blend the tomato soup', 'Turn off the heat. Blend the soup until smooth with a stick blender, or in a blender with the lid slightly open. Stir in {cream} and {basil}. Taste, add salt and pepper.']] }],
    serve: 'Make the grilled cheese fresh: butter the bread, fill it with the cheese slices, and fry 3 to 4 minutes per side.',
  },
  pork_noodle_soup: {
    short: 'pork soup', in: 'pot', max: 6,
    chop: [['ginger', 'grated'], ['garlic', 'grated'], ['mushrooms', 'sliced']],
    blocks: [{ hands: 21, steps: [
      ['Brown the pork', 'Heat {sesame_oil} in a large pot on medium-high heat for 1 minute. Add {ground_pork} and break it up. Cook 6 minutes, until no pink is left.'],
      ['Add the broth', 'Add the ginger and garlic and stir for 1 minute. Add {broth} and {soy_sauce} and bring to a boil (5 to 7 minutes).'],
      ['Finish the pork soup', 'Add the mushrooms and simmer 4 minutes. Stir in {spinach} until it wilts. Turn off the heat.'],
    ] }],
    serve: 'Cook the rice noodles and an egg per person fresh. Add them to the hot soup with sliced green onions.',
  },
  chicken_tinga: {
    short: 'tinga', in: 'pan', also: ['a large pot'], max: 6,
    chop: [['onion', 'sliced'], ['garlic', 'chopped']],
    mix: ['Blend the tinga sauce', 'Blend {canned_tomato}, {chipotle}, {cumin}, {=0.5 tsp} salt and the garlic you chopped for the tinga until smooth, about 30 seconds.'],
    blocks: [{ hands: 8, wait: 14, mind: 'A gentle bubble is enough', steps: [
      ['Boil the chicken', 'Put {chicken_breast} in a large pot. Cover with water by 2 cm (1 in) and add 1 tsp salt. Bring to a boil (6 to 8 minutes), then turn the heat to low.'],
    ] }, { hands: 20, steps: [
      ['Shred the chicken', `Cut the thickest piece: ${SAFE}. Keep {=0.5 cup} of the cooking water. Shred the chicken with 2 forks.`],
      ['Cook the onion', 'Heat {olive_oil} in a large frying pan on medium heat for 1 minute. Add the onion and cook 5 minutes, until soft.'],
      ['Simmer the tinga', 'Add the sauce and the cooking water you kept. Simmer 5 minutes. Add the chicken and simmer 5 minutes more, until the sauce clings. Taste, add salt if needed and turn off the heat.'],
    ] }],
    serve: 'Fill warm corn tortillas with the tinga, cabbage tossed with lime, avocado, sour cream and cilantro.',
  },
  chicken_salad_wraps: {
    short: 'chicken salad', in: 'pot', max: 6,
    chop: [['celery', 'finely chopped'], ['green_onion', 'finely chopped'], ['dill', 'finely chopped']],
    blocks: [{ hands: 7, wait: 14, mind: 'A gentle bubble is enough', steps: [
      ['Boil the chicken', 'Put {chicken_breast} in a pot. Cover with cold water by 2 cm (1 in) and add 1 tsp salt. Bring to a gentle bubble (5 to 7 minutes), then turn the heat to low.'],
    ] }, { hands: 12, steps: [
      ['Shred the chicken', `Lift the chicken onto a clean board. Cut the thickest part: ${SAFE}. Let it cool 5 minutes, then shred or chop it.`],
      ['Mix the chicken salad', 'In a big bowl, stir {greek_yogurt}, {mustard}, the juice of {lemon}, {=0.25 tsp} salt and a pinch of pepper. Mix in the chicken, celery, green onion and dill. Put it in the fridge.'],
    ] }],
    serve: 'Fold in cubes of avocado and spoon it into romaine leaves. No need to heat it.',
  },

  /* ----- Rice and grains cooked in the dish ----- */
  quinoa_skillet: {
    short: 'quinoa skillet', in: 'pan', max: 4,
    chop: [['onion', 'small pieces'], ['bell_pepper', 'small cubes']],
    blocks: [{ hands: 11, wait: 15, mind: LIDON, steps: [
      ['Soften the vegetables', 'Heat {olive_oil} in a large, deep frying pan on medium heat for 1 minute. Add the onion and pepper and cook 5 minutes, until soft.'],
      ['Add the quinoa', 'Add the rinsed quinoa, {cumin}, {chili_powder}, {canned_tomato}, {broth} and {=0.5 tsp} salt. Bring to a bubble (3 to 4 minutes), put the lid on and turn the heat to low.'],
    ] }, { hands: 2, wait: 5, mind: LIDON, steps: [['Add beans and corn', 'Stir the rinsed beans and {corn} into the quinoa skillet. Put the lid back on.']] },
    { hands: 1, steps: [['Check the quinoa skillet', 'The liquid should be gone and the quinoa soft. Taste, add salt if needed and turn off the heat.']] }],
    serve: 'Top with sliced avocado and chopped cilantro.',
  },
  beef_burrito_skillet: {
    short: 'burrito skillet', in: 'pot', max: 6,
    chop: [],
    blocks: [{ hands: 16, wait: 18, mind: LIDON, steps: [
      ['Brown the beef', 'Put {ground_beef} in a large, wide pot on medium-high heat and break it up. Cook 7 minutes, until no pink is left.'],
      ['Add spices and rice', 'Rinse {rice} in a sieve. Stir {chili_powder}, {cumin}, {=0.5 tsp} salt and the rice into the beef for 1 minute.'],
      ['Add beans and salsa', 'Add the rinsed beans, {salsa} and {=1 cup} water. Bring to a boil (5 to 7 minutes), put the lid on and turn the heat to low.'],
    ] }, { hands: 4, steps: [['Finish the burrito skillet', 'The rice should be tender. Stir in {corn} and sprinkle {cheddar} on top. Put the lid on for 3 minutes, until it melts. Turn off the heat.']] }],
    serve: 'Scatter the sliced green onions on top.',
  },
  spanish_chicken_rice: {
    short: 'Spanish chicken', in: 'pot', max: 6,
    chop: [['onion', 'small pieces'], ['bell_pepper', 'small cubes'], ['garlic', 'chopped']],
    meat: ['Cut the chicken', 'Cut {chicken_thigh} into large bite-size pieces, about 4 cm (1½ in). Toss with {paprika*0.5} and {=0.5 tsp} salt. {fridge}'],
    blocks: [{ hands: 22, wait: 18, mind: 'Leave the lid on, no stirring', steps: [
      ['Brown the chicken', 'Heat {olive_oil} in a large, wide pot on medium-high heat for 1 minute. Brown the chicken 5 to 6 minutes, turning. Move it to a clean plate. It finishes cooking later.', ROUNDS],
      ['Soften the vegetables', 'Add the onion and pepper and cook 5 minutes. Add the garlic and {paprika*0.5} and stir for 1 minute.'],
      ['Add the rice', 'Rinse {rice} in a sieve and stir it in. Add {canned_tomato}, {broth} and {=0.5 tsp} salt, and put the chicken on top. Bring to a boil (5 to 7 minutes), put the lid on and turn the heat to low.'],
    ] }, { hands: 6, steps: [['Finish the Spanish chicken', `Scatter {frozen_peas} on top, put the lid back on and turn off the heat. Leave it 5 minutes. Cut a big piece of chicken: ${SAFE}.`]] }],
    serve: 'Squeeze over some lemon.',
  },
  chicken_biryani: {
    short: 'biryani', in: 'pot', pans: 2, also: ['another large pot'], max: 4,
    chop: [['garlic', 'grated'], ['ginger', 'grated'], ['onion', 'sliced'], ['mint', 'chopped'], ['cilantro', 'chopped']],
    meat: ['Marinate the chicken', 'Cut {chicken_thigh} into 4 cm (1½ in) pieces. Mix with {greek_yogurt}, {garam_masala}, {chili_powder}, {turmeric}, the juice of {lemon}, {=1 tsp} salt, and the garlic and ginger you grated for the biryani. {fridge}'],
    blocks: [{ hands: 37, wait: 20, mind: 'Lowest heat, lid tight, no stirring', steps: [
      ['Soak rice and saffron', 'Rinse {rice} until the water runs clear and leave it in cold water. Crush {saffron} into a cup with {=2 tbsp} hot water.'],
      ['Fry the onions', 'Heat {olive_oil} in a large, heavy pot on medium heat for 1 minute. Fry the onions 15 minutes, stirring often, until deep golden brown. Move half of them to a plate for the top.'],
      ['Cook the chicken', 'Fill another large pot with water, add 1 tbsp salt and bring it to a boil. Meanwhile, add the chicken and all its marinade to the onions. Cook 10 minutes, stirring, until the sauce is thick. Stir in half the mint and half the cilantro.'],
      ['Half-cook the rice', 'Drain the rice and add it to the boiling water. Boil 5 minutes only: soft outside, still firm in the middle. Drain well.'],
      ['Layer the biryani', 'Spread the rice over the chicken. Dot with {butter} and pour over the saffron water and {=3 tbsp} water. Put the lid on tightly and turn the heat to the lowest.'],
    ] }, { hands: 6, steps: [['Finish the biryani', `Turn off the heat and leave the lid on for 5 minutes. Scatter over the fried onions and the rest of the mint and cilantro. Cut a big piece of chicken: ${SAFE}.`]] }],
    serve: 'Good as it is. Add a splash of water before you heat it.',
  },
  jollof_rice: {
    short: 'jollof rice', in: 'pot', max: 6,
    chop: [['bell_pepper', 'chunks'], ['onion', 'sliced'], ['garlic', 'chopped'], ['ginger', 'chopped']],
    mix: ['Blend the jollof sauce', 'Blend {canned_tomato}, {chili_flakes}, the bell pepper, garlic, ginger and half the onion you cut for the jollof until smooth, about 30 seconds.'],
    meat: ['Season the chicken', 'Rub {chicken_thigh} with {curry_powder*0.5}, {thyme*0.5} and {=0.5 tsp} salt. {fridge}'],
    blocks: [{ hands: 32, wait: 25, mind: 'Leave the lid on, no stirring', steps: [
      ['Brown the chicken', 'Heat {olive_oil*0.3334} in a large, wide pot on medium-high heat for 1 minute. Brown the chicken 4 minutes on each side. Move it to a clean plate. It finishes cooking later.', ROUNDS],
      ['Fry onion and tomato paste', 'Turn the heat to medium. Add {olive_oil*0.6666} and the rest of the onion. Cook 4 minutes. Stir in {tomato_paste} for 2 minutes, until it darkens.'],
      ['Cook the sauce down', 'Add the blended sauce, {curry_powder*0.5}, {thyme*0.5}, {bay_leaves} and {=0.5 tsp} salt. Simmer 10 minutes, stirring often, until thick.'],
      ['Add the rice', 'Rinse {rice} in a sieve until the water runs clear. Stir it in with {broth} and lay the chicken on top. Bring to a boil (3 to 5 minutes), put the lid on tightly and turn the heat to low.'],
    ] }, { hands: 6, steps: [['Finish the jollof rice', `Turn off the heat and leave the lid on for 5 minutes. Cut the thickest piece of chicken: ${SAFE}. Take out the bay leaves and fluff the rice.`]] }],
    serve: 'Good as it is. Add a splash of water before you heat it.',
  },
  mujadara: {
    short: 'mujadara', in: 'pot', also: ['a large frying pan'], max: 4,
    chop: [['onion', 'sliced']],
    blocks: [{ hands: 8, wait: 15, due: 'The lentils are done. Drain them now.', steps: [
      ['Boil the lentils', 'Put the rinsed lentils in a large pot with {=3 cup} water. Bring to a boil (6 to 8 minutes), then turn the heat to medium-low.'],
    ] }, { hands: 29, pans: 2, steps: [
      ['Drain the lentils', 'Drain the lentils in a sieve. They should be tender but still whole. Keep the pot.'],
      ['Start the onions', 'Heat {olive_oil*0.75} in a large frying pan on medium-high heat for 1 minute. Add the onions and a pinch of salt. Cook 6 minutes, stirring now and then.'],
      ['Cook the rice and lentils', 'Rinse {rice}. In the lentil pot, warm {olive_oil*0.25} on medium heat and stir in {cumin} and the rice for 1 minute. Add the lentils, {=1 cup} water and {=0.5 tsp} salt. Bring to a boil (3 to 4 minutes), put the lid on and turn the heat to low. Keep stirring the onions in between.'],
      ['Brown the onions', 'Cook the onions 15 minutes more, stirring often, until deep brown. Turn the heat down if they darken too fast.'],
      ['Finish the mujadara', 'The rice should be tender. Turn off the heat, stir in half the onions and put the rest on top.'],
    ] }],
    serve: 'Make a quick salad with cucumber, tomato, parsley, lemon juice and a pinch of salt.',
  },
  mushroom_rice: {
    short: 'mushroom rice', in: 'pot', max: 4,
    chop: [['mushrooms', 'sliced'], ['onion', 'small pieces'], ['garlic', 'chopped']],
    blocks: [{ hands: 20, wait: 18, mind: 'Lid on, stir it twice', steps: [
      ['Brown the mushrooms', 'Heat {olive_oil} and {butter} in a large pot on medium-high heat for 1 minute. Add the mushrooms and cook 7 minutes, until golden.'],
      ['Soften the onion', 'Add the onion and cook 4 minutes. Add the garlic and stir for 1 minute.'],
      ['Add the rice', 'Stir in {rice} for 1 minute. Add {broth}, bring to a boil (5 to 7 minutes), put the lid on and turn the heat to low.'],
    ] }, { hands: 3, steps: [['Finish the mushroom rice', 'The rice should be soft. Stir in {parmesan} and {spinach} until creamy, with a splash of water if it’s too thick. Taste and turn off the heat.']] }],
    serve: 'Stir in a splash of water: it thickens in the fridge.',
  },
  chickpea_shawarma_bowls: {
    short: 'chickpea shawarma', in: 'pan', pans: 2, also: ['a pot for the quinoa'], max: 4,
    chop: [['cucumber', 'small cubes'], ['tomato', 'small cubes'], ['garlic', 'chopped']],
    mix: ['Mix the salad', 'Mix the cucumber and tomato you cut for the chickpea shawarma with the juice of {lemon*0.5} and a pinch of salt. Keep it in the fridge until you pack.'],
    blocks: [{ hands: 18, wait: 5, mind: LIDON, steps: [
      ['Start the quinoa', 'Put the rinsed quinoa in a pot with {=1 cup} water and a pinch of salt. Bring to a boil (4 to 6 minutes), put the lid on and turn the heat to low.'],
      ['Crisp the chickpeas', 'Pat the rinsed chickpeas dry. Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Add the chickpeas, {cumin}, {paprika} and a pinch of salt. Cook 10 minutes, shaking the pan now and then. Add the garlic for the last minute. Turn off the pan.'],
    ] }, { hands: 1, steps: [['Turn off the quinoa', 'The water should be gone. Turn off the heat and fluff the quinoa with a fork.']] }],
    pack: 'Let the quinoa and chickpeas cool a little, then add the salad.',
    serve: 'Whisk the tahini with lemon juice, a pinch of salt and a little water, and pour it over. Good cold.',
  },
  lemon_chicken_quinoa: {
    short: 'chicken quinoa bowls', in: 'pan', pans: 2, also: ['a pot for the quinoa'], max: 6,
    chop: [['cucumber', 'small cubes'], ['tomato', 'small cubes'], ['garlic', 'grated']],
    mix: ['Mix the salad', 'Mix the cucumber and tomato you cut for the chicken quinoa bowls with {olive_oil*0.5}, the juice of {lemon*0.5} and a pinch of salt. Keep it in the fridge until you pack.'],
    meat: ['Season the chicken', 'Rub {chicken_breast} with the garlic you grated for the bowls, the juice of {lemon*0.5}, {=0.5 tsp} salt and a pinch of pepper. {fridge}'],
    blocks: [{ hands: 6, wait: 15, mind: LIDON, steps: [
      ['Start the quinoa', 'Put the rinsed quinoa in a pot with {=1.5 cup} water and a pinch of salt. Bring to a boil (4 to 6 minutes), put the lid on and turn the heat to low.'],
    ] }, { hands: 18, steps: [
      ['Turn off the quinoa', 'The water should be gone. Turn off the heat and leave the lid on.'],
      ['Cook the chicken', `Heat {olive_oil*0.5} in a large frying pan on medium-high heat for 1 minute. Cook the chicken 6 minutes on each side, until golden. Cut the thickest part: ${SAFE}. Turn off the heat.`, ROUNDS],
      ['Slice the chicken', 'Let it rest 3 minutes on a clean board, then slice it. Fluff the quinoa with a fork.'],
    ] }],
    pack: 'Let the chicken and quinoa cool a little, then add the salad.',
    serve: 'Crumble over the feta. Good cold.',
  },

  /* ----- Pasta ----- */
  meatballs: {
    short: 'meatballs', in: 'pan', pans: 2, also: PASTA_POT, max: 4, prep: 11,
    chop: [['garlic', 'grated']],
    meat: ['Roll the meatballs', 'Mix {ground_turkey}, {breadcrumbs}, {eggs}, {parmesan}, {=0.5 tsp} salt and half the garlic you grated for the meatballs with your hands. With wet hands, roll it into {=12 balls}. {fridge}'],
    blocks: [{ hands: 15, wait: 9, due: DRAIN, mind: 'Stir the pasta once or twice', steps: [
      WATER,
      ['Brown the meatballs', 'Heat {olive_oil} in a large, deep frying pan on medium-high heat for 1 minute. Brown the meatballs 6 minutes, turning them so all sides get colour.', ROUNDS],
      ['Add the sauce', 'Add {canned_tomato}, the rest of the garlic and a pinch of salt. When it bubbles, put the lid on and turn the heat to low.'],
      PASTA,
    ] }, { hands: 4, steps: [
      ['Drain the pasta', 'Taste a piece: just tender is right. Drain it.'],
      ['Check the meatballs', `Cut one open: ${SAFE}. Not yet? Give them 5 more minutes. Turn off the heat and spoon the meatballs and sauce over the pasta.`],
    ] }],
    serve: 'Good as it is. Add a splash of water before you heat it.',
  },
  bolognese: {
    short: 'bolognese', in: 'pan', pans: 2, also: PASTA_POT, max: 6,
    chop: [['onion', 'finely chopped'], ['carrot', 'grated'], ['garlic', 'chopped']],
    blocks: [{ hands: 20, wait: 9, due: DRAIN, mind: 'Stir the sauce and the pasta once or twice', steps: [
      WATER,
      ['Soften the vegetables', 'Heat {olive_oil} in a large, deep frying pan on medium heat for 1 minute. Add the onion and carrot and cook 5 minutes, until soft.'],
      ['Brown the beef', 'Turn the heat to medium-high. Add {ground_beef} and break it up. Cook 7 minutes, until no pink is left. Stir in the garlic for 1 minute.'],
      ['Add the tomatoes', 'Add {canned_tomato}, {=0.5 tsp} salt and a pinch of pepper. When it bubbles, turn the heat to low.'],
      PASTA,
    ] }, { hands: 4, steps: [['Finish the bolognese', 'Taste the pasta: just tender is right. Keep a mug of the water, then drain it. Mix it with the sauce and a splash of the water. Taste, add salt if needed and turn off the heat.']] }],
    serve: 'Top with the parmesan.',
  },
  lentil_bolognese: {
    short: 'lentil bolognese', in: 'pan', pans: 2, also: PASTA_POT, max: 6,
    chop: [['onion', 'finely chopped'], ['carrot', 'grated'], ['garlic', 'chopped']],
    blocks: [{ hands: 14, wait: 6, mind: LENTILS, steps: [
      WATER,
      ['Soften the vegetables', 'Heat {olive_oil} in a large, deep frying pan on medium heat for 1 minute. Add the onion and carrot and cook 5 minutes, until soft. Stir in the garlic for 1 minute.'],
      ['Add the lentils', 'Add the rinsed lentils, {canned_tomato}, {=1 cup} water and {=0.5 tsp} salt. When it bubbles, turn the heat to low.'],
    ] }, { hands: 2, wait: 9, due: DRAIN, mind: 'Stir the sauce and the pasta once or twice', steps: [['Cook the pasta', 'Stir the lentil bolognese. When the water boils, add {pasta} to it and stir.']] },
    { hands: 4, steps: [['Finish the lentil bolognese', 'The lentils should be soft. Taste the pasta: just tender is right. Keep a mug of the water, then drain it. Mix it with the sauce and a splash of the water. Taste and turn off the heat.']] }],
    serve: 'Good as it is. Add a splash of water before you heat it.',
  },
  vegan_chili_mac: {
    short: 'chili mac', in: 'pot', max: 4,
    chop: [['onion', 'small pieces'], ['bell_pepper', 'small cubes'], ['garlic', 'chopped']],
    blocks: [{ hands: 15, wait: 11, due: 'The pasta is done. Turn off the heat.', mind: 'Stir it often so the pasta doesn’t stick', steps: [
      ['Soften the vegetables', 'Heat {olive_oil} in a large pot on medium heat for 1 minute. Add the onion and pepper and cook 5 to 6 minutes, until soft.'],
      ['Toast the spices', 'Add the garlic, {chili_powder} and {cumin}. Stir for 1 minute.'],
      ['Add everything else', 'Add {canned_tomato}, {broth}, the rinsed beans, {corn} and {=0.5 tsp} salt. Bring to a boil (5 to 7 minutes). Stir in {pasta} and turn the heat to medium.'],
    ] }, { hands: 1, steps: [['Check the chili mac', 'The pasta should be tender. Too thick? Add a splash of water. Taste, add salt if needed and turn off the heat.']] }],
    serve: 'Stir in a splash of water before you heat it.',
  },
  skillet_lasagna: {
    short: 'skillet lasagna', in: 'pan', max: 4,
    chop: [['onion', 'small pieces'], ['garlic', 'chopped']],
    mix: ['Mix the ricotta', 'Mix {ricotta} with {parmesan*0.5} and a pinch of salt and pepper.'],
    blocks: [{ hands: 17, wait: 16, mind: 'Stir every 5 minutes so nothing sticks', steps: [
      ['Brown the beef and onion', 'Put {ground_beef} and the onion in a large, deep frying pan on medium-high heat. Cook 8 minutes, breaking it up, until no pink is left. Stir in the garlic and {italian_seasoning} for 1 minute.'],
      ['Add sauce and noodles', 'Add {marinara}, {=1 cup} water and {=0.5 tsp} salt. Bring to a boil (5 to 7 minutes). Break {pasta} (lasagna noodles) into 5 cm (2 in) pieces and push them under the sauce. Put the lid on and turn the heat to low.'],
    ] }, { hands: 6, steps: [['Finish the skillet lasagna', 'The noodles should be tender. Drop spoonfuls of the ricotta on top, then {mozzarella} and {parmesan*0.5}. Put the lid on for 4 minutes, until the cheese melts. Turn off the heat and tear over {basil}.']] }],
    serve: 'Good as it is.',
  },
  tomato_pasta: {
    short: 'tomato pasta', in: 'pan', pans: 2, also: PASTA_POT, max: 6,
    chop: [['onion', 'finely chopped'], ['garlic', 'chopped']],
    blocks: [{ hands: 14, wait: 9, due: DRAIN, mind: 'Stir the sauce and the pasta once or twice', steps: [
      WATER,
      ['Soften the onion', 'Heat {olive_oil} in a large, deep frying pan on medium heat for 1 minute. Add the onion and cook 5 minutes, until soft. Stir in the garlic for 1 minute.'],
      ['Add the tomatoes', 'Add {canned_tomato} and {=0.5 tsp} salt. When it bubbles, turn the heat to low.'],
      PASTA,
    ] }, { hands: 5, steps: [['Finish the tomato pasta', 'Taste the pasta: just tender is right. Keep a mug of the water, then drain it. Stir {spinach} into the sauce until it wilts. Add the pasta, {parmesan*0.5} and a splash of the water and toss. Turn off the heat.']] }],
    serve: 'Top with the rest of the parmesan.',
  },
  pesto_pasta: {
    short: 'pesto pasta', in: 'pan', pans: 2, also: PASTA_POT, max: 6,
    chop: [['tomato', 'small pieces']],
    blocks: [{ hands: 17, wait: 9, due: DRAIN, mind: 'Stir the pasta once or twice', steps: [
      WATER,
      ['Cook the chicken', `Season {chicken_breast} with salt and pepper. Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Cook the chicken 6 minutes on each side, until golden. Cut the thickest part: ${SAFE}. Move it to a clean board and turn off the pan.`, ROUNDS],
      PASTA,
    ] }, { hands: 5, steps: [
      ['Toss the pesto pasta', 'Taste the pasta: just tender is right. Keep a mug of the water, then drain it. Put it back in the pot off the heat with {pesto}, {spinach}, the tomatoes and a splash of the water. Toss until the spinach wilts.'],
      ['Add the chicken', 'Slice the chicken and put it on the pasta with {parmesan}.'],
    ] }],
    serve: 'Good cold, or warmed up gently.',
  },
  stroganoff: {
    short: 'mushroom stroganoff', in: 'pan', pans: 2, also: PASTA_POT, max: 4,
    chop: [['mushrooms', 'sliced'], ['onion', 'sliced'], ['garlic', 'chopped']],
    blocks: [{ hands: 17, wait: 9, due: DRAIN, mind: 'Stir the sauce and the pasta once or twice', steps: [
      WATER,
      ['Brown the mushrooms', 'Melt {butter} in a large, deep frying pan on medium-high heat for 1 minute. Add the mushrooms and onion. Cook 9 to 10 minutes, stirring now and then, until golden and dry.'],
      ['Add the broth', 'Stir in the garlic and {paprika} for 1 minute. Add {broth}. When it bubbles, turn the heat to low.'],
      PASTA,
    ] }, { hands: 4, steps: [['Finish the mushroom stroganoff', 'Taste the pasta: just tender is right. Drain it. Turn off the heat under the sauce and stir in {greek_yogurt}, {=0.5 tsp} salt and a pinch of pepper. Toss with the pasta.']] }],
    serve: 'Warm it gently with a splash of water, without boiling.',
  },
  baked_feta_pasta: {
    short: 'baked feta pasta', in: 'dish', pans: 1, also: PASTA_POT, max: 4,
    chop: [['tomato', 'wedges'], ['garlic', 'smashed']],
    blocks: [{ hands: 5, wait: 11, oven: 200, waitPans: 1, due: 'The water is boiling. Time for the pasta.', steps: [
      ['Fill the baking dish', 'Put the tomatoes and garlic in a baking dish. Toss with {olive_oil} and a pinch of salt and put {feta} in the middle. Put it in the oven.'],
      WATER,
    ] }, { hands: 2, wait: 9, oven: 200, waitPans: 1, due: 'Take the feta out of the oven and drain the pasta.', steps: [['Cook the pasta', 'Leave the feta in the oven. When the water boils, add {pasta} to it and stir.']] },
    { hands: 5, steps: [['Finish the baked feta pasta', 'Take the dish out. Taste the pasta: just tender is right. Keep a mug of the water, then drain it. Mash the feta, tomatoes and garlic with a fork. Stir in the pasta, {spinach} and a splash of the water until glossy.']] }],
    serve: 'Add a splash of water before you heat it.',
  },
  tuscan_chicken: {
    short: 'Tuscan chicken', in: 'pan', pans: 2, also: PASTA_POT, max: 4,
    chop: [['garlic', 'chopped'], ['sun_dried_tomatoes', 'chopped']],
    meat: ['Slice the chicken', 'Slice each piece of {chicken_breast} in half through the middle, to make thin cutlets. Season with {italian_seasoning}, {=0.5 tsp} salt and a pinch of pepper. {fridge}'],
    blocks: [{ hands: 18, wait: 9, due: DRAIN, mind: 'Stir the pasta once or twice', steps: [
      WATER,
      ['Cook the chicken', `Heat {olive_oil} in a large, deep frying pan on medium-high heat for 1 minute. Cook the chicken 4 to 5 minutes on each side, until golden. Cut one: ${SAFE}. Move it to a clean plate.`, ROUNDS],
      ['Make the sauce', 'Turn the heat to medium. Stir the garlic and sun-dried tomatoes for 1 minute. Add {broth} and scrape up the brown bits. Add {cream} and simmer 2 minutes. Turn off the heat.'],
      PASTA,
    ] }, { hands: 5, steps: [['Finish the Tuscan chicken', 'Taste the pasta: just tender is right. Drain it. Warm the sauce on low heat and stir in {parmesan}, then {spinach} until it wilts. Slice the chicken, and toss it all together. Taste and turn off the heat.']] }],
    serve: 'Warm it gently with a splash of water or milk.',
  },
  beef_stroganoff: {
    short: 'beef stroganoff', in: 'pan', pans: 2, also: ['a large pot for the noodles'], max: 4,
    chop: [['mushrooms', 'sliced'], ['onion', 'sliced'], ['garlic', 'chopped']],
    meat: ['Slice the steak', 'Slice {steak} across the grain into strips about 1 cm (½ in) wide. Season with {=0.25 tsp} salt and a pinch of pepper. {fridge}'],
    blocks: [{ hands: 23, wait: 7, due: 'Drain the noodles now, so they don’t go soft.', mind: 'Stir the noodles once or twice', steps: [
      ['Put the noodle water on', 'Fill a large pot with water and add 1 tbsp salt. Put the lid on and turn the heat to high. It comes to a boil during the next steps.'],
      ['Sear the steak', 'Heat {olive_oil} in a large, deep frying pan on high heat for 1 minute. Sear the steak 2 minutes on each side, just until browned. Move it to a clean plate.', 'Sear the steak in 2 rounds, so it browns instead of steaming.'],
      ['Brown the mushrooms', 'Turn the heat to medium. Add {butter}, the mushrooms and onion. Cook 8 minutes, until golden and dry.'],
      ['Make the sauce', 'Stir in the garlic and {flour} for 1 minute. Slowly stir in {broth} and simmer 3 minutes, until thick. Turn off the heat.'],
      ['Cook the noodles', 'When the water boils, add {egg_noodles} and stir.'],
    ] }, { hands: 4, steps: [['Finish the beef stroganoff', 'Drain the noodles. Warm the sauce on low heat and stir in {sour_cream} and {mustard}, without boiling. Add the steak and its juices for 1 minute. Turn off the heat and spoon it over the noodles.']] }],
    serve: 'Warm it gently, without boiling. Scatter with chopped parsley.',
  },
  turkish_pasta: {
    short: 'Turkish pasta', in: 'pan', pans: 2, also: PASTA_POT, max: 6,
    chop: [['garlic', 'chopped'], ['onion', 'finely chopped']],
    blocks: [{ hands: 17, wait: 9, due: DRAIN, mind: 'Stir the pasta once or twice', steps: [
      WATER,
      ['Brown the beef', 'Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Cook the onion 3 minutes. Add {lean_ground_beef} and break it up. Cook 7 minutes, until no pink is left.'],
      ['Add the spices', 'Stir in the garlic, {tomato_paste}, {cumin}, {paprika}, {=0.25 tsp} salt and a pinch of pepper for 1 minute. Turn off the heat.'],
      PASTA,
    ] }, { hands: 5, steps: [['Finish the Turkish pasta', 'Taste the pasta: just tender is right. Keep a mug of the water, then drain it. Warm the beef on medium heat with {butter}, {chili_flakes} and a splash of the water for 1 minute, until it sizzles. Toss with the pasta and turn off the heat.']] }],
    serve: 'Stir the yogurt with a squeeze of lemon and a pinch of salt. Spoon it over the hot pasta with chopped parsley.',
  },
  cottage_cheese_pasta: {
    short: 'cottage cheese pasta', in: 'pan', pans: 2, also: PASTA_POT, max: 4,
    chop: [['garlic', 'chopped'], ['tomato', 'small cubes']],
    mix: ['Blend the cheese sauce', 'Blend {cottage_cheese}, {parmesan} and the juice of {lemon} until completely smooth, about 1 minute. Keep it in the fridge.'],
    meat: ['Cut the chicken', 'Cut {chicken_breast} into bite-size pieces, about 2.5 cm (1 in). Season with {italian_seasoning}, {=0.5 tsp} salt and a pinch of pepper. {fridge}'],
    blocks: [{ hands: 15, wait: 9, due: DRAIN, mind: 'Stir the pasta once or twice', steps: [
      WATER,
      ['Cook the chicken', `Heat {olive_oil} in a large, deep frying pan on medium-high heat for 1 minute. Cook the chicken 7 minutes, turning, until golden. Cut a big piece: ${SAFE}.`, ROUNDS],
      ['Add garlic and tomato', 'Stir in the garlic and tomato for 1 minute. Turn off the heat.'],
      PASTA,
    ] }, { hands: 5, steps: [['Finish the cottage cheese pasta', 'Taste the pasta: just tender is right. Keep a mug of the water, then drain it. Put the chicken pan on low heat and stir in {spinach} until it wilts. Add the pasta, the cheese sauce and a splash of the water. Toss for 1 minute without boiling, then turn off the heat.']] }],
    serve: 'Warm it gently with a splash of water, without boiling.',
  },
  mac_and_cheese: {
    short: 'mac and cheese', in: 'pot', pans: 2, also: ['a small frying pan'], max: 4,
    chop: [['broccoli', 'small florets']],
    blocks: [{ hands: 27, steps: [
      WATER,
      ['Toast the breadcrumbs', 'Melt {butter*0.25} in a small frying pan on medium heat. Stir {breadcrumbs} and {paprika} in it 2 to 3 minutes, until golden. Tip them into a bowl.'],
      ['Cook pasta and broccoli', 'When the water boils, add {pasta} (macaroni) and cook 6 minutes. Add the broccoli and cook 3 minutes more. Drain.'],
      ['Make the cheese sauce', 'Melt {butter*0.75} in the empty pot on medium heat. Whisk in {flour} for 1 minute. Slowly whisk in {milk} and simmer 4 minutes, until it coats a spoon.'],
      ['Finish the mac and cheese', 'Turn the heat to low. Stir in {mustard} and {cheddar} until smooth. Add a pinch of salt and pepper, then the pasta and broccoli. Turn off the heat and top with the breadcrumbs.'],
    ] }],
    serve: 'Add a splash of milk before you heat it.',
  },
  tofu_noodles: {
    short: 'tofu noodles', in: 'pan', pans: 2, also: ['a pot for the noodles'], max: 4,
    chop: [['bell_pepper', 'thin strips'], ['carrot', 'thin strips'], ['ginger', 'grated'], ['garlic', 'grated']],
    mix: ['Cut the tofu', 'Press {tofu} dry between clean towels, then cut it into 2 cm (¾ in) cubes.'],
    blocks: [{ hands: 26, steps: [
      ['Put the noodle water on', 'Fill a pot with water, put the lid on and turn the heat to high. It comes to a boil during the next step.'],
      ['Fry the tofu', 'Heat {sesame_oil} in a large frying pan on medium-high heat for 1 minute. Fry the tofu 8 minutes, turning, until golden.', ROUNDS2],
      ['Cook the noodles', 'Cook {rice_noodles} in the boiling water as the pack says, usually 4 to 8 minutes. Drain and rinse with cold water so they don’t stick.'],
      ['Finish the tofu noodles', 'Add the pepper, carrot, ginger and garlic to the tofu. Stir-fry 3 minutes. Add the noodles and {soy_sauce} and toss 2 minutes. Turn off the heat.'],
    ] }],
    serve: 'Scatter the sliced green onions on top.',
  },
  egg_noodle_stirfry: {
    short: 'egg noodles', in: 'pan', pans: 2, also: ['a pot for the noodles'], max: 4,
    chop: [['cabbage', 'thinly sliced'], ['carrot', 'grated'], ['bell_pepper', 'thin strips'], ['garlic', 'chopped'], ['green_onion', 'sliced']],
    blocks: [{ hands: 20, steps: [
      ['Put the noodle water on', 'Fill a pot with water, put the lid on and turn the heat to high. It comes to a boil during the next steps.'],
      ['Scramble the eggs', 'Beat {eggs} with a fork. Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Stir the eggs in it 1 to 2 minutes, until set. Move them to a plate.'],
      ['Cook the vegetables', 'Add the cabbage, carrot and pepper to the pan. Stir-fry 4 minutes, until just soft. Stir in the garlic and turn off the heat.'],
      ['Cook the noodles', 'Cook {rice_noodles} in the boiling water as the pack says, usually 4 to 8 minutes. Drain and rinse with cold water.'],
      ['Finish the egg noodles', 'Put the vegetables back on medium-high heat. Add the noodles, {soy_sauce} and {sesame_oil} and toss 2 minutes, until hot. Stir in the eggs and green onions. Turn off the heat.'],
    ] }],
    serve: 'Good as it is.',
  },
  edamame_noodles: {
    short: 'peanut noodles', in: 'pot', max: 4,
    chop: [['carrot', 'thin strips'], ['cucumber', 'thin strips'], ['garlic', 'grated'], ['green_onion', 'sliced']],
    mix: ['Mix the peanut sauce', 'Whisk {peanut_butter}, {soy_sauce}, {maple}, {=3 tbsp} warm water and the garlic you grated for the peanut noodles until smooth.'],
    blocks: [{ hands: 18, steps: [
      ['Cook noodles and edamame', 'Bring a large pot of water to a boil (8 to 10 minutes). Cook {rice_noodles} as the pack says, usually 4 to 8 minutes. Add {edamame} for the last 3 minutes. Drain and rinse with cold water.'],
      ['Toss the peanut noodles', 'Off the heat, toss the noodles and edamame with the sauce. Too thick? Add a spoon of warm water. Mix in the carrot, cucumber and green onions.'],
    ] }],
    serve: 'Squeeze over the lime and toss. Good cold.',
  },
  lemongrass_bun: {
    short: 'lemongrass chicken', in: 'pan', pans: 2, also: ['a pot for the noodles'], max: 4,
    chop: [['lemongrass', 'finely chopped'], ['garlic', 'grated'], ['carrot', 'thin strips'], ['cucumber', 'thin strips']],
    mix: ['Mix the dipping sauce', 'Stir {brown_sugar*0.5} into {=4 tbsp} warm water until it dissolves. Add {fish_sauce*0.6667}, the juice of {lime}, {rice_vinegar} and {chili_flakes}. ' + JAR],
    meat: ['Marinate the chicken', 'Mix the lemongrass and garlic you cut for the lemongrass chicken with {fish_sauce*0.3333}, {brown_sugar*0.5}, {olive_oil} and a pinch of pepper. Coat {chicken_thigh} in it. {fridge}'],
    blocks: [{ hands: 23, steps: [
      ['Put the noodle water on', 'Fill a pot with water, put the lid on and turn the heat to high. It comes to a boil during the next step.'],
      ['Cook the chicken', `Heat a large frying pan on medium-high heat for 2 minutes. Cook the chicken 5 to 6 minutes on each side, until charred at the edges. Cut the thickest piece: ${SAFE}. Move it to a clean board and turn off the heat.`, ROUNDS],
      ['Cook the noodles', 'Cook {rice_noodles} in the boiling water as the pack says, usually 4 to 5 minutes. Drain and rinse with cold water. Slice the chicken.'],
    ] }],
    pack: 'Let the chicken cool a little, then add the noodles, carrot and cucumber.',
    serve: 'Add the romaine, mint and peanuts and pour over the dipping sauce. Good cold.',
  },

  /* ----- Pan dinners ----- */
  beef_tacos: {
    short: 'taco beef', in: 'pan', max: 6,
    chop: [],
    blocks: [{ hands: 13, steps: [
      ['Brown the beef', 'Heat a large frying pan on medium-high heat for 1 to 2 minutes. Add {ground_beef} and break it up. Cook 7 to 8 minutes, until no pink is left.'],
      ['Add the spices', 'Add {chili_powder}, {cumin}, {=0.5 tsp} salt and {=3 tbsp} water. Stir 2 minutes, until saucy. Turn off the heat.'],
    ] }],
    serve: 'Toss the cabbage with lime juice and a pinch of salt. Fill warm tortillas with the beef, cabbage, cheddar and salsa.',
  },
  beef_bulgogi: {
    short: 'bulgogi', in: 'pan', max: 6, rice: true,
    chop: [['garlic', 'grated'], ['ginger', 'grated']],
    mix: ['Mix the bulgogi sauce', 'In a cup, mix {soy_sauce}, {honey}, {sesame_oil}, and the garlic and ginger you grated for the bulgogi.'],
    blocks: [{ hands: 13, steps: [
      ['Brown the beef', 'Heat a large frying pan on medium-high heat for 1 to 2 minutes. Add {ground_beef} and break it up. Cook 7 to 8 minutes, until no pink is left. Spoon out most of the fat.'],
      ['Add the sauce', 'Pour in the bulgogi sauce. Stir 2 minutes, until glossy. Turn off the heat.'],
    ] }],
    serve: 'Add grated carrot, sliced cucumber and green onions.',
  },
  turkey_sweet_potato_skillet: {
    short: 'turkey skillet', in: 'pan', max: 4,
    chop: [['sweet_potato', 'small cubes'], ['onion', 'small pieces'], ['bell_pepper', 'small cubes'], ['garlic', 'chopped']],
    blocks: [{ hands: 22, steps: [
      ['Soften the sweet potato', 'Heat {olive_oil} in a large, deep frying pan on medium heat for 1 minute. Add the sweet potato, a pinch of salt and {=3 tbsp} water. Put the lid on and cook 8 minutes, stirring once.'],
      ['Brown the turkey', 'Take the lid off and turn the heat to medium-high. Add {ground_turkey}, the onion and pepper. Cook 8 to 9 minutes, breaking it up, until no pink is left.'],
      ['Finish the turkey skillet', 'Add the garlic, {paprika}, {cumin} and {=0.5 tsp} salt and stir for 1 minute. Stir in {spinach} until it wilts. Check that the sweet potato is soft, then turn off the heat.'],
    ] }],
    serve: 'Crumble over the feta.',
  },
  tofu_stirfry: {
    short: 'tofu stir-fry', in: 'pan', max: 4, rice: true,
    chop: [['bell_pepper', 'strips'], ['broccoli', 'small florets'], ['garlic', 'grated'], ['ginger', 'grated']],
    mix: ['Cut the tofu', 'Press {tofu} dry between clean towels, then cut it into 2 cm (¾ in) cubes.'],
    blocks: [{ hands: 22, steps: [
      ['Fry the tofu', 'Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Fry the tofu 8 minutes, turning, until golden. Move it to a plate.', ROUNDS2],
      ['Cook the vegetables', 'Add the pepper, broccoli and {=2 tbsp} water. Stir-fry 4 minutes, until bright and just tender. Stir in the garlic and ginger for 1 minute.'],
      ['Finish the tofu stir-fry', 'Put the tofu back, add {soy_sauce} and toss for 1 minute. Turn off the heat.'],
    ] }],
    serve: 'Scatter the sliced green onions on top.',
  },
  pork_tacos: {
    short: 'taco pork', in: 'pan', max: 6,
    chop: [],
    meat: ['Slice the pork', 'Cut {pork_tenderloin} into thin slices, about ½ cm (¼ in). Toss with {chili_powder} and {=0.5 tsp} salt. {fridge}'],
    blocks: [{ hands: 12, steps: [
      ['Cook the pork', 'Heat {olive_oil} in a large frying pan on high heat for 2 minutes. Add the pork and cook 4 to 5 minutes, turning, until browned with no pink inside.', ROUNDS],
      ['Add the pineapple', 'Add {pineapple} and cook 2 minutes, until it gets brown spots. Turn off the heat.'],
    ] }],
    serve: 'Fill warm tortillas and top with chopped onion, cilantro and a squeeze of lime.',
  },
  cashew_chicken: {
    short: 'cashew chicken', in: 'pan', max: 6, rice: true,
    chop: [['bell_pepper', 'chunks'], ['broccoli', 'small florets'], ['garlic', 'grated'], ['ginger', 'grated']],
    mix: ['Mix the cashew chicken sauce', 'In a cup, mix {soy_sauce}, {honey}, and the garlic and ginger you grated for the cashew chicken.'],
    meat: ['Cut the chicken', 'Cut {chicken_breast} into 2 cm (¾ in) cubes. {fridge}'],
    blocks: [{ hands: 16, steps: [
      ['Brown the chicken', 'Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Cook the chicken 6 to 7 minutes, turning, until no pink is left inside.', ROUNDS],
      ['Cook the vegetables', 'Add the pepper, broccoli and {=2 tbsp} water. Stir-fry 4 minutes, until bright green.'],
      ['Finish the cashew chicken', 'Pour in the sauce and toss 2 minutes, until glossy. Turn off the heat.'],
    ] }],
    serve: 'Scatter the cashews on top.',
  },
  greek_turkey_bowls: {
    short: 'Greek turkey', in: 'pan', max: 4,
    chop: [['garlic', 'grated']],
    blocks: [{ hands: 11, steps: [
      ['Cook the turkey', 'Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Add {ground_turkey}, the garlic, {cumin} and {=0.5 tsp} salt. Break it up and cook 8 to 9 minutes, until no pink is left. Turn off the heat.'],
    ] }],
    serve: 'Make a salad of romaine, tomato and cucumber. Stir the yogurt with grated cucumber, lemon juice and a pinch of salt, and spoon it on top.',
  },
  greek_pitas: {
    short: 'Greek chicken', in: 'pan', max: 6,
    chop: [['garlic', 'grated']],
    mix: ['Mix the yogurt sauce', 'Mix {greek_yogurt}, the juice of {lemon*0.5}, a pinch of salt and the garlic you grated for the Greek chicken. ' + JAR],
    meat: ['Slice the chicken', 'Slice {chicken_breast} into thin strips, about ½ cm (¼ in) wide. Toss with {cumin}, the juice of {lemon*0.5} and {=0.5 tsp} salt. {fridge}'],
    blocks: [{ hands: 11, steps: [
      ['Cook the chicken', `Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Cook the chicken 7 to 8 minutes, stirring now and then, until golden. Cut a thick piece: ${SAFE}. Turn off the heat.`, ROUNDS],
    ] }],
    serve: 'Fill warm pita with the chicken, cucumber, tomato and the yogurt sauce.',
  },
  peanut_chicken: {
    short: 'peanut chicken', in: 'pan', max: 6, rice: true,
    chop: [['zucchini', 'thick slices'], ['bell_pepper', 'strips'], ['garlic', 'chopped']],
    mix: ['Mix the peanut sauce', 'Whisk {peanut_butter}, {soy_sauce}, the juice of {lime} and {=3 tbsp} warm water until smooth.'],
    meat: ['Slice the chicken', 'Slice {chicken_breast} into thin strips, about ½ cm (¼ in) wide. {fridge}'],
    blocks: [{ hands: 15, steps: [
      ['Cook the chicken', 'Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Cook the chicken 6 minutes, until no pink is left inside.', ROUNDS],
      ['Cook the vegetables', 'Add the zucchini, pepper and garlic. Stir-fry 4 to 5 minutes, until just tender.'],
      ['Finish the peanut chicken', 'Pour in the peanut sauce and toss for 1 minute. Turn off the heat.'],
    ] }],
    serve: 'Add a splash of water if the sauce has thickened.',
  },
  thai_chicken_salad: {
    short: 'Thai chicken salad', in: 'pan', max: 6,
    chop: [['cabbage', 'thinly sliced'], ['carrot', 'grated'], ['bell_pepper', 'thin strips'], ['cilantro', 'chopped']],
    mix: ['Mix the peanut dressing', 'Whisk {peanut_butter}, {soy_sauce}, the juice of {lime}, {honey} and {=2 tbsp} warm water until smooth. ' + JAR],
    blocks: [{ hands: 17, steps: [
      ['Cook the chicken', `Season {chicken_breast} with salt and pepper. Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Cook the chicken 6 minutes on each side, until golden. Cut the thickest part: ${SAFE}. Turn off the heat.`, ROUNDS],
      ['Slice the chicken', 'Let the chicken rest 3 minutes on a clean board, then slice it thinly.'],
    ] }],
    pack: 'Mix the cabbage, carrot, pepper and cilantro in the boxes. Add the chicken once it has cooled a little.',
    serve: 'Toss with the peanut dressing. No need to heat it.',
  },
  chicken_mushroom: {
    short: 'creamy mushroom chicken', in: 'pan', pans: 2, also: ['a pot for the potatoes'], max: 4,
    chop: [['potato', 'cubes'], ['mushrooms', 'sliced'], ['garlic', 'chopped']],
    meat: ['Cut the chicken', 'Cut {chicken_breast} into bite-size pieces, about 2.5 cm (1 in). Season with salt and pepper. {fridge}'],
    blocks: [{ hands: 25, steps: [
      ['Boil the potatoes', 'Put the potatoes in a pot, cover with cold water and add 1 tsp salt. Turn the heat to high. When they boil, turn it down to medium.'],
      ['Brown the chicken', `Heat {olive_oil} in a large, deep frying pan on medium-high heat for 1 minute. Cook the chicken 6 minutes, until golden. Cut a big piece: ${SAFE}. Move it to a clean plate.`, ROUNDS],
      ['Brown the mushrooms', 'Add the mushrooms and cook 7 minutes, until golden and dry. Stir in the garlic for 1 minute. Add {broth} and let it bubble 3 minutes.'],
      ['Finish the mushroom chicken', 'Turn the heat to low. Stir in the chicken and {spinach} until it wilts. Turn off the heat and stir in {greek_yogurt}, {=0.5 tsp} salt and a pinch of pepper.'],
      ['Drain the potatoes', 'Poke a potato with a fork. Soft? Drain them. Still hard? Give them a few more minutes.'],
    ] }],
    serve: 'Warm it gently, without boiling.',
  },
  beef_kofta: {
    short: 'kofta', in: 'pan', max: 6, prep: 9,
    chop: [['onion', 'grated'], ['garlic', 'grated']],
    mix: ['Mix the yogurt sauce', 'Mix {greek_yogurt}, the juice of {lemon}, a pinch of salt and half the garlic you grated for the kofta. ' + JAR],
    meat: ['Shape the kofta', 'Mix {ground_beef}, {cumin}, {paprika}, {=0.5 tsp} salt, a pinch of pepper, the onion and the rest of the garlic you grated for the kofta. Shape it into {=6 sausages}, about 10 cm (4 in) long. {fridge}'],
    blocks: [{ hands: 13, steps: [
      ['Cook the kofta', 'Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Cook the kofta 9 to 10 minutes, turning every couple of minutes, until browned all over. Cut one open: no pink inside, or 71°C (160°F). Turn off the heat.', ROUNDS],
    ] }],
    serve: 'Fill warm pita with the kofta, tomato, cucumber and the yogurt sauce.',
  },
  beef_larb: {
    short: 'larb', in: 'pan', max: 6,
    chop: [['green_onion', 'sliced']],
    mix: ['Mix the lime sauce', 'In a cup, mix the juice of {lime}, {soy_sauce}, {honey} and {chili_powder}.'],
    blocks: [{ hands: 11, steps: [
      ['Brown the beef', 'Heat a large frying pan on medium-high heat for 1 to 2 minutes. Add {ground_beef} and break it up. Cook 7 to 8 minutes, until no pink is left. Spoon out most of the fat.'],
      ['Finish the larb', 'Turn off the heat. Stir in the lime sauce and the green onion.'],
    ] }],
    serve: 'Spoon into romaine leaves and top with cucumber and cilantro.',
  },
  tempeh_broccoli: {
    short: 'sticky tempeh', in: 'pan', max: 4, rice: true,
    chop: [['broccoli', 'small florets'], ['garlic', 'grated'], ['ginger', 'grated']],
    mix: ['Mix the sauce, cut the tempeh', 'In a cup, mix {soy_sauce}, {maple}, {sesame_oil}, {=2 tbsp} water, and the garlic and ginger you grated for the tempeh. Cut {tempeh} into thin slices, about ½ cm (¼ in).'],
    blocks: [{ hands: 15, steps: [
      ['Fry the tempeh', 'Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Cook the tempeh 3 minutes on each side, until golden.', ROUNDS2],
      ['Steam the broccoli', 'Push the tempeh to one side. Add the broccoli and {=3 tbsp} water. Put the lid on for 3 minutes, until bright green.'],
      ['Add the sauce', 'Pour in the sauce and toss 1 to 2 minutes, until thick and sticky. Turn off the heat.'],
    ] }],
    serve: 'Scatter the sliced green onions on top.',
  },
  tempeh_tacos: {
    short: 'taco tempeh', in: 'pan', max: 6,
    chop: [],
    blocks: [{ hands: 11, steps: [
      ['Brown the tempeh', 'Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Crumble in {tempeh} and cook 5 to 6 minutes, stirring, until browned.'],
      ['Add the spices', 'Add {chili_powder}, {cumin}, {soy_sauce} and {=3 tbsp} water. Stir 2 minutes, until it soaks in. Turn off the heat.'],
    ] }],
    serve: 'Fill warm tortillas with the tempeh, cabbage tossed with lime, avocado and salsa.',
  },
  tofu_lettuce_wraps: {
    short: 'peanut tofu', in: 'pan', max: 4,
    chop: [['carrot', 'grated'], ['ginger', 'grated']],
    mix: ['Mix the peanut sauce', 'Whisk {peanut_butter}, {soy_sauce}, the juice of {lime}, {maple}, {=2 tbsp} warm water and the ginger you grated for the peanut tofu until smooth.'],
    blocks: [{ hands: 14, steps: [
      ['Fry the tofu', 'Press {tofu} dry with a clean towel. Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Crumble in the tofu and cook 9 to 10 minutes, stirring now and then, until golden.'],
      ['Finish the peanut tofu', 'Pour in the peanut sauce, add the carrot and stir for 1 minute. Turn off the heat.'],
    ] }],
    serve: 'Spoon into romaine leaves and top with cucumber.',
  },
  creamy_garlic_chicken: {
    short: 'garlic chicken', in: 'pan', max: 4,
    chop: [['garlic', 'chopped']],
    blocks: [{ hands: 20, steps: [
      ['Cook the chicken', `Pat {chicken_thigh} dry and season with salt and pepper. Heat {olive_oil} in a large, deep frying pan on medium-high heat for 1 minute. Cook the chicken 6 minutes on each side, until golden. Cut the thickest piece: ${SAFE}. Move it to a clean plate.`, ROUNDS],
      ['Make the garlic sauce', 'Turn the heat to medium. Add {butter} and the garlic and stir for 1 minute. Add {cream} and simmer 2 minutes. Stir in {parmesan}.'],
      ['Finish the garlic chicken', 'Add {spinach} a handful at a time until it wilts, about 2 minutes. Put the chicken back in and spoon the sauce over. Turn off the heat.'],
    ] }],
    serve: 'Warm it gently, without boiling.',
  },
  burger_salad: {
    short: 'burger salad', in: 'pan', max: 6,
    chop: [],
    blocks: [{ hands: 17, steps: [
      ['Crisp the bacon', 'Cook {bacon} in a large frying pan on medium heat 7 to 8 minutes, until crisp. Move it to paper towel, then chop it.', 'Cook the bacon in 2 rounds.'],
      ['Brown the beef', 'Pour off most of the fat. Turn the heat to medium-high. Add {ground_beef}, {=0.5 tsp} salt and a pinch of pepper. Cook 7 minutes, breaking it up, until no pink is left. Stir in the bacon and turn off the heat.'],
    ] }],
    serve: 'Pile onto romaine, tomato and cucumber with the cheddar. Mix the mayo with the paprika, a squeeze of lemon and a little water, and pour it over.',
  },
  pork_mushroom_cream: {
    short: 'creamy pork', in: 'pan', pans: 2, also: ['a pot for the green beans'], max: 4,
    chop: [['mushrooms', 'sliced'], ['green_beans', 'trimmed'], ['garlic', 'chopped']],
    meat: ['Cut the pork', 'Cut {pork_tenderloin} into rounds about 2 cm (¾ in) thick. Press them a little flatter and season with salt and pepper. {fridge}'],
    blocks: [{ hands: 25, steps: [
      ['Put the bean water on', 'Fill a pot with water, add 1 tsp salt, put the lid on and turn the heat to high. It comes to a boil during the next steps.'],
      ['Cook the pork', 'Heat {olive_oil} in a large, deep frying pan on medium-high heat for 1 minute. Cook the pork 3 minutes on each side, until golden and 63°C (145°F) inside. Move it to a clean plate.', ROUNDS],
      ['Brown the mushrooms', 'Add {butter} and the mushrooms. Cook 7 minutes, until golden. Stir in the garlic for 1 minute.'],
      ['Cook the green beans', 'Cook the green beans in the boiling water for 4 minutes, then drain.'],
      ['Finish the creamy pork', 'Add {cream} to the mushrooms and simmer 2 minutes. Add {=0.25 tsp} salt and a pinch of pepper. Put the pork back in and turn off the heat.'],
    ] }],
    serve: 'Warm it gently, without boiling.',
  },
  swedish_meatballs: {
    short: 'Swedish meatballs', in: 'pan', pans: 2, also: ['a pot for the potatoes'], max: 4, prep: 12,
    chop: [['potato', 'chunks'], ['onion', 'grated'], ['green_beans', 'trimmed']],
    meat: ['Roll the meatballs', 'Mix {ground_turkey}, {breadcrumbs}, {eggs}, {=0.5 tsp} salt and the onion you grated for the Swedish meatballs. With wet hands, roll it into balls about 3 cm (1¼ in). {fridge}'],
    blocks: [{ hands: 28, steps: [
      ['Boil the potatoes', 'Put the potatoes in a pot, cover with cold water and add 1 tsp salt. Turn the heat to high. When they boil, turn it down to medium.'],
      ['Cook the meatballs', `Melt {butter*0.5} in a large, deep frying pan on medium heat. Cook the meatballs 11 to 12 minutes, turning, until browned all over. Cut one open: ${SAFE}. Move them to a clean plate.`, ROUNDS],
      ['Make the gravy', 'Add {broth} and {soy_sauce} to the pan and scrape up the brown bits. Let it bubble 3 minutes. Turn the heat to low, stir in {cream} and put the meatballs back for 2 minutes. Turn off the heat.'],
      ['Add the green beans', 'Add the green beans to the potatoes and cook 4 minutes. Lift the beans out with a slotted spoon.'],
      ['Mash the potatoes', 'Poke a potato: it should be very soft. Drain and mash with {butter*0.5} and a pinch of salt.'],
    ] }],
    serve: 'Warm it gently, without boiling.',
  },
  sweet_sour_pork: {
    short: 'sweet and sour pork', in: 'pan', max: 6, rice: true,
    chop: [['bell_pepper', 'chunks'], ['onion', 'chunks'], ['garlic', 'chopped']],
    mix: ['Mix the sweet and sour sauce', 'In a cup, mix {soy_sauce}, {honey}, the juice of {lime} and {=3 tbsp} juice from the pineapple can (or water).'],
    meat: ['Slice the pork', 'Cut {pork_tenderloin} into thin strips, about ½ cm (¼ in) wide. {fridge}'],
    blocks: [{ hands: 15, steps: [
      ['Brown the pork', 'Heat {olive_oil} in a large frying pan on high heat for 1 minute. Cook the pork 4 to 5 minutes, stirring, until browned with no pink inside. Move it to a clean plate.', ROUNDS],
      ['Cook the vegetables', 'Add the pepper and onion. Stir-fry 3 to 4 minutes, until just tender. Add the garlic and {pineapple} for 1 minute.'],
      ['Finish the sweet and sour pork', 'Put the pork back, pour in the sauce and toss 2 minutes, until glossy. Turn off the heat.'],
    ] }],
    serve: 'Good as it is, with its rice.',
  },
  joojeh_kabab: {
    short: 'joojeh', in: 'pan', max: 4, rice: true, prep: 7,
    chop: [['onion', 'grated'], ['tomato', 'halved']],
    mix: ['Steep the saffron', 'Crush {saffron} between your fingers into a cup. Add {=2 tbsp} hot water and leave it.'],
    meat: ['Marinate the chicken', 'Cut {chicken_thigh} into large chunks, about 4 cm (1½ in). Mix with {greek_yogurt}, the juice of {lemon}, {turmeric}, {=1 tsp} salt, half the saffron water and the onion you grated for the joojeh. {fridge}'],
    blocks: [{ hands: 19, steps: [
      ['Cook the chicken', `Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Shake off the extra marinade and cook the chicken 11 to 12 minutes, turning, until golden and charred at the edges. Cut a big piece: ${SAFE}. Move it to a clean plate.`, ROUNDS],
      ['Char the tomatoes', 'Cook the tomatoes cut side down in the same pan for 3 minutes. Turn off the heat.'],
    ] }],
    pack: 'Stir {butter} into its rice and pour over the rest of the saffron water.',
    serve: 'Good as it is, with its rice.',
  },
  kabab_koobideh: {
    short: 'koobideh', in: 'pan', max: 4, rice: true, prep: 9,
    chop: [['onion', 'grated']],
    mix: ['Steep the saffron', 'Crush {saffron} between your fingers into a cup. Add {=2 tbsp} hot water and leave it.'],
    meat: ['Shape the kababs', 'Squeeze the juice out of the onion you grated for the koobideh. Mix it with {ground_beef}, {turmeric}, {=1 tsp} salt and a pinch of pepper. Knead for 2 minutes, until sticky. Shape it into {=4 logs}, flat and about 2 cm (¾ in) thick. {fridge}'],
    blocks: [{ hands: 14, steps: [
      ['Cook the koobideh', 'Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Cook the kababs 4 to 5 minutes on each side, until browned. Cut one: no pink inside, or 71°C (160°F). Turn off the heat.', ROUNDS],
    ] }],
    pack: 'Stir {butter} into its rice and pour over the saffron water.',
    serve: 'Add fresh tomato, or char it in a hot pan for 3 minutes.',
  },
  kuku_sabzi: {
    short: 'kuku sabzi', in: 'pan', max: 4,
    chop: [['cilantro', 'finely chopped'], ['parsley', 'finely chopped'], ['dill', 'finely chopped'], ['green_onion', 'finely chopped']],
    blocks: [{ hands: 6, wait: 14, mind: 'Medium-low heat, with the lid on', steps: [
      ['Mix eggs and herbs', 'Beat {eggs} in a big bowl with {turmeric}, {=1 tsp} salt and a pinch of pepper. Stir in the cilantro, parsley, dill and green onions.'],
      ['Start the kuku', 'Heat {olive_oil} in a large non-stick frying pan on medium-low heat for 1 minute. Pour in the mix, spread it flat and put the lid on.'],
    ] }, { hands: 6, steps: [['Flip the kuku', 'The top should be almost set. Not yet? Give it a few more minutes. Cut it into quarters in the pan with a spatula, flip each one and cook 4 minutes more. Turn off the heat and cut it into wedges.']] }],
    serve: 'Stir grated cucumber into the yogurt with a pinch of salt. Eat with the kuku and warm pita. Good cold.',
  },
  honey_garlic_pork_chops: {
    short: 'pork chops', in: 'pan', pans: 2, also: ['a pot for the potatoes'], max: 4,
    chop: [['potato', 'chunks'], ['garlic', 'chopped'], ['green_beans', 'trimmed']],
    mix: ['Mix the honey glaze', 'In a cup, mix {honey}, {soy_sauce} and {=2 tbsp} water.'],
    blocks: [{ hands: 27, steps: [
      ['Boil the potatoes', 'Put the potatoes in a pot, cover with cold water and add 1 tsp salt. Turn the heat to high. When they boil, turn it down to medium.'],
      ['Cook the pork chops', 'Pat {pork_chops} dry and season with salt and pepper. Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Cook the chops 4 to 5 minutes on each side, until golden and 63°C (145°F) inside. Move them to a clean plate.', ROUNDS],
      ['Glaze the pork chops', 'Turn the heat to medium. Stir {butter*0.3334} and the garlic in the pan for 1 minute. Pour in the glaze and let it bubble 2 minutes. Turn the chops in it and turn off the heat.'],
      ['Add the green beans', 'Add the green beans to the potatoes and cook 4 minutes. Lift the beans out with a slotted spoon.'],
      ['Mash the potatoes', 'Poke a potato: it should be soft. Still hard? Give it a few more minutes. Drain and mash with {butter*0.6666}, {milk} and {=0.5 tsp} salt.'],
    ] }],
    serve: 'Warm the pork gently, so it stays juicy.',
  },
  gochujang_tofu: {
    short: 'gochujang tofu', in: 'pan', max: 4, rice: true, prep: 5,
    chop: [['garlic', 'chopped']],
    mix: ['Mix the sauce, cut the tofu', 'In a cup, mix {gochujang}, {soy_sauce}, {maple}, {rice_vinegar}, {=2 tbsp} water and the garlic you chopped for the gochujang tofu. Press {tofu} dry between clean towels, cut it into 2 cm (¾ in) cubes and toss with {cornstarch} and a pinch of salt.'],
    blocks: [{ hands: 21, steps: [
      ['Fry the tofu', 'Heat {olive_oil} in a large non-stick frying pan on medium-high heat for 1 minute. Fry the tofu 9 to 10 minutes, turning, until golden and crunchy.', ROUNDS2],
      ['Finish the gochujang tofu', 'Turn the heat to low. Pour in the sauce and toss for 1 minute. Turn off the heat. Cook {edamame} in the microwave with a splash of water for 3 minutes, until steaming hot.'],
    ] }],
    serve: 'Add sliced cucumber and green onions.',
  },
  turkey_zoodle_bolognese: {
    short: 'turkey bolognese', in: 'pot', max: 4,
    chop: [['onion', 'finely chopped'], ['carrot', 'finely chopped'], ['celery', 'finely chopped'], ['garlic', 'chopped']],
    blocks: [{ hands: 21, wait: 17, mind: STIR, steps: [
      ['Soften the vegetables', 'Heat {olive_oil*0.5} in a large pot on medium heat for 1 minute. Add the onion, carrot and celery and cook 8 minutes, until soft.'],
      ['Brown the turkey', 'Turn the heat to medium-high. Add {ground_turkey} and break it up. Cook 8 to 9 minutes, until no pink is left.'],
      ['Add the tomatoes', `Stir in the garlic, {tomato_paste} and {italian_seasoning} for 1 minute. Add {canned_tomato}, {=0.5 cup} water and {=0.5 tsp} salt. When it bubbles, turn the heat to low and ${LID}.`],
    ] }, { hands: 1, steps: [['Finish the turkey bolognese', 'Tear in {basil}. Taste, add salt if needed and turn off the heat.']] }],
    serve: 'Cut the zucchini into long ribbons and cook them 2 minutes in hot oil. Spoon the sauce on top.',
  },
  fajita_cauli_bowl: {
    short: 'fajita bowls', in: 'pan', pans: 2, also: ['a second large frying pan'], max: 4,
    chop: [['bell_pepper', 'thin strips'], ['onion', 'thin strips'], ['cauliflower', 'like rice']],
    meat: ['Slice the chicken', 'Slice {chicken_breast} into thin strips, about ½ cm (¼ in) wide. Toss with {chili_powder}, {cumin} and {=0.5 tsp} salt. {fridge}'],
    blocks: [{ hands: 22, steps: [
      ['Cook the chicken', `Heat {olive_oil*0.5} in a large frying pan on medium-high heat for 1 minute. Cook the chicken 6 to 7 minutes, turning, until browned. Cut a thick piece: ${SAFE}. Move it to a clean plate.`, ROUNDS],
      ['Cook the peppers', 'Add {olive_oil*0.25}, the peppers and onion. Cook 6 minutes, until soft. Put the chicken back and turn off the heat.'],
      ['Cook the cauliflower rice', 'Heat {olive_oil*0.25} in a second large frying pan on medium-high heat for 1 minute. Cook the cauliflower with a pinch of salt 5 minutes, stirring, until tender. Turn off the heat.'],
    ] }],
    serve: 'Mash the avocado with lime juice and chopped cilantro, and add it with the salsa.',
  },
  bibimbap: {
    short: 'bibimbap', in: 'pan', pans: 2, also: ['a pot for the greens'], max: 4, rice: true, prep: 5,
    chop: [['garlic', 'grated'], ['carrot', 'thin strips'], ['zucchini', 'thin strips']],
    mix: ['Mix the 2 bibimbap sauces', 'For the beef: mix {soy_sauce}, {brown_sugar} and the garlic you grated for the bibimbap. For serving: mix {gochujang}, {rice_vinegar}, {sesame_oil*0.5} and {=1 tbsp} water. Keep the serving sauce in a small jar in the fridge.'],
    blocks: [{ hands: 25, steps: [
      ['Cook sprouts and spinach', 'Bring a pot of water to a boil (6 to 8 minutes). Cook {bean_sprouts} 2 minutes, add {spinach} for the last 30 seconds, then drain. Squeeze out the water and toss with {sesame_oil*0.5} and a pinch of salt.'],
      ['Cook carrot and zucchini', 'Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Cook the carrot 2 minutes, add the zucchini and a pinch of salt and cook 2 minutes more. Move them to a plate.'],
      ['Cook the beef', 'Add {ground_beef} and break it up. Cook 6 minutes, until no pink is left. Add the beef sauce and stir for 1 minute. Turn off the heat.'],
    ] }],
    pack: 'Put the beef, carrot, zucchini and greens side by side on the rice.',
    serve: 'Fry an egg for each person and add the gochujang sauce.',
  },
  mapo_tofu: {
    short: 'mapo tofu', in: 'pan', max: 4, rice: true,
    chop: [['garlic', 'finely chopped'], ['ginger', 'finely chopped']],
    mix: ['Cut the tofu', 'Cut {tofu} into 2 cm (¾ in) cubes. In a cup, mix {cornstarch} with {=2 tbsp} cold water.'],
    blocks: [{ hands: 16, steps: [
      ['Brown the pork', 'Heat {olive_oil} in a large, deep frying pan on medium-high heat for 1 minute. Add {ground_pork} and break it up. Cook 5 minutes, until crisp with no pink left.'],
      ['Fry the bean paste', 'Turn the heat to medium. Stir in {chili_bean_paste} for 1 minute, until the oil turns red. Add the garlic, ginger and {chili_flakes} for 30 seconds.'],
      ['Simmer the tofu', 'Add {broth} and {soy_sauce}. When it bubbles, slide in the tofu and simmer 5 minutes. Nudge it gently instead of stirring.'],
      ['Finish the mapo tofu', 'Stir the cornstarch water again and pour it in. Simmer 1 minute, until glossy. Turn off the heat.'],
    ] }],
    serve: 'Scatter the sliced green onions on top.',
  },
  pad_kra_pao: {
    short: 'Thai basil chicken', in: 'pan', max: 6, rice: true, prep: 8,
    chop: [['green_beans', 'small pieces'], ['garlic', 'finely chopped']],
    mix: ['Mix the basil chicken sauce', 'In a cup, mix {oyster_sauce}, {soy_sauce}, {fish_sauce}, {brown_sugar} and {=1 tbsp} water.'],
    meat: ['Chop the chicken', 'Finely chop {chicken_thigh} into ½ cm (¼ in) pieces, or pulse it briefly in a food processor. {fridge}'],
    blocks: [{ hands: 13, steps: [
      ['Fry the chicken', 'Heat {olive_oil*0.3334} in a large frying pan on high heat for 1 minute. Stir the garlic and {chili_flakes} in it for 20 seconds. Add the chicken and cook 5 to 6 minutes, breaking it up, until no pink is left.', ROUNDS],
      ['Finish the Thai basil chicken', 'Add the green beans and cook 2 minutes. Pour in the sauce and cook 1 minute, until everything is coated. Turn off the heat.'],
    ] }],
    serve: 'Stir the basil into the hot chicken. Fry an egg for each person in the rest of the oil.',
  },
  nicoise_salad: {
    short: 'niçoise', in: 'pot', max: 4,
    chop: [['potato', 'cubes'], ['green_beans', 'trimmed'], ['red_onion', 'sliced'], ['tomato', 'wedges']],
    mix: ['Mix the dressing', 'Mix {olive_oil}, {red_wine_vinegar}, {mustard} and a pinch of salt and pepper. ' + JAR],
    blocks: [{ hands: 9, wait: 3, due: 'Time to add the eggs.', steps: [
      ['Boil the potatoes', 'Put the potatoes in a large pot, cover with cold water and add 1 tsp salt. Bring to a boil (8 to 10 minutes), then turn the heat to medium.'],
    ] }, { hands: 1, wait: 5, due: 'Time to add the green beans.', steps: [['Add the eggs', 'Lower {eggs} into the pot with the potatoes, using a spoon.']] },
    { hands: 1, wait: 4, due: 'Turn off the heat and drain the pot now.', steps: [['Add the green beans', 'Add the green beans to the same pot.']] },
    { hands: 7, steps: [
      ['Cool everything', 'Drain the pot. Put the potatoes, beans and eggs in cold water until cool, then drain. Peel the eggs and cut them in quarters.'],
      ['Mix the niçoise', 'Drain {tuna}. Mix the potatoes, beans, tomato, red onion, {olives} and tuna with a spoon of the dressing. Lay the eggs on top and put it in the fridge.'],
    ] }],
    serve: 'Serve on the romaine with the rest of the dressing. No need to heat it.',
  },

  /* ----- Oven dinners ----- */
  bbq_chicken_af: {
    short: 'BBQ chicken', in: 'tray', max: 6,
    chop: [['sweet_potato', 'cubes']],
    blocks: [{ hands: 4, wait: 10, oven: 220, steps: [
      ['Start the sweet potatoes', 'Put the sweet potatoes on oven trays. Toss with {olive_oil}, {paprika} and a pinch of salt. Spread them out and put the trays in the oven.', TRAYS],
    ] }, { hands: 4, wait: 22, oven: 220, steps: [['Add the BBQ chicken', 'Take the trays out and push the sweet potatoes to the sides. Put {chicken_breast} in the middle and brush it with {bbq_sauce*0.5} from a separate cup. Put the trays back in the oven. Wash the brush and your hands.']] },
    { hands: 5, steps: [
      ['Check the BBQ chicken', `Take the trays out. Cut the thickest piece of chicken: ${SAFE}. Not yet? Give it 5 more minutes. Brush with {bbq_sauce*0.5}.`],
      ['Heat the corn', 'Put {corn} in a bowl with a splash of water and a pinch of salt. Microwave 3 minutes, until steaming hot.'],
    ] }],
    serve: 'Good as it is.',
  },
  af_chicken: {
    short: 'paprika chicken', in: 'tray', max: 6,
    chop: [['potato', 'chunks'], ['garlic', 'finely chopped']],
    blocks: [{ hands: 4, wait: 14, oven: 220, steps: [
      ['Start the potatoes', 'Put the potatoes on oven trays. Toss with {olive_oil*0.5} and a pinch of salt. Spread them out and put the trays in the oven.', TRAYS],
    ] }, { hands: 5, wait: 23, oven: 220, steps: [['Add the paprika chicken', 'Take the trays out and push the potatoes to the sides. Rub {chicken_thigh} with {olive_oil*0.5}, {paprika}, the garlic and {=0.5 tsp} salt. Put it in the middle and put the trays back in the oven. Wash your hands.']] },
    { hands: 2, steps: [['Check the paprika chicken', `Take the trays out. Cut the thickest piece of chicken: ${SAFE}. The potatoes should be golden.`]] }],
    serve: 'Squeeze over some lemon.',
  },
  af_tenders: {
    short: 'chicken tenders', in: 'tray', max: 4, prep: 10,
    chop: [['sweet_potato', 'thick sticks']],
    meat: ['Coat the chicken', 'Cut {chicken_breast} into strips about 2 cm (¾ in) wide. Beat {eggs} in a bowl. Mix {breadcrumbs}, {paprika} and {=0.5 tsp} salt on a plate. Dip each strip in the egg, then press it into the crumbs. {fridge}'],
    blocks: [{ hands: 4, wait: 12, oven: 220, steps: [
      ['Start the fries', 'Put the sweet potatoes on an oven tray. Toss with {olive_oil} and a pinch of salt. Spread them out and put the tray in the oven.'],
    ] }, { hands: 4, wait: 17, oven: 220, mind: 'Turn the tenders and the fries once, halfway', steps: [['Add the chicken tenders', 'Turn the fries. Lay the tenders on a second oven tray, without touching each other. Put both trays in the oven and wash your hands.']] },
    { hands: 2, steps: [['Check the chicken tenders', `Take the trays out. Cut a thick tender: ${SAFE}.`]] }],
    trays: 2,
    serve: 'Heat them in the oven, so they get crisp again.',
  },
  caprese_chicken: {
    short: 'caprese chicken', in: 'tray', max: 6,
    chop: [['zucchini', 'thick slices'], ['tomato', 'sliced']],
    blocks: [{ hands: 9, wait: 24, oven: 200, steps: [
      ['Fill the trays', 'Toss the zucchini on oven trays with {olive_oil} and a pinch of salt. Flatten thick pieces of {chicken_breast} to about 2 cm (¾ in), season with salt and pepper and add them. Wash your hands.', TRAYS],
      ['Top the chicken', 'Spread {pesto} on the chicken. Lay the tomatoes on it, then {mozzarella}. Put the trays in the oven.'],
    ] }, { hands: 2, steps: [['Check the caprese chicken', `Take the trays out. Cut the thickest piece of chicken: ${SAFE}. Not yet? Give it 5 more minutes.`]] }],
    serve: 'Good as it is.',
  },
  lemon_chicken_cauli: {
    short: 'chicken and cauliflower', in: 'tray', max: 6,
    chop: [['cauliflower', 'small florets'], ['garlic', 'chopped']],
    blocks: [{ hands: 5, wait: 26, oven: 220, mind: 'Turn everything once, halfway', steps: [
      ['Fill the trays', 'Put {chicken_thigh} and the cauliflower on oven trays. Add {olive_oil}, the garlic, {paprika}, {=1 tsp} salt and a pinch of pepper. Toss with your hands, spread out in one layer and wash your hands. Put the trays in the oven.', TRAYS],
    ] }, { hands: 2, steps: [['Check the chicken', `Take the trays out. Cut the thickest piece of chicken: ${SAFE}.`]] }],
    serve: 'Squeeze over some lemon and crumble over the feta.',
  },
  sweet_tacos: {
    short: 'sweet potato tacos', in: 'tray', max: 6,
    chop: [['sweet_potato', 'cubes']],
    blocks: [{ hands: 4, wait: 26, oven: 220, mind: 'Turn everything once, halfway', steps: [
      ['Fill the trays', 'Put the sweet potatoes on oven trays. Toss with {olive_oil}, {cumin}, {chili_powder} and {=0.5 tsp} salt. Spread them out and put the trays in the oven.', TRAYS],
    ] }, { hands: 2, steps: [['Add the beans', 'Take the trays out. The sweet potatoes should be soft inside. Stir the rinsed beans into them while they’re hot.']] }],
    serve: 'Fill warm tortillas and top with avocado, feta, cilantro and a squeeze of lime.',
  },
  quesadilla: {
    short: 'quesadillas', in: 'tray', max: 4,
    chop: [['bell_pepper', 'small cubes'], ['green_onion', 'sliced']],
    blocks: [{ hands: 11, wait: 12, oven: 220, mind: 'Flip them once, halfway', steps: [
      ['Mash the beans', 'Put half the rinsed beans in a bowl with {cumin} and a pinch of salt. Mash them with a fork, then stir in the rest of the beans.'],
      ['Fill the quesadillas', 'Brush oven trays with {olive_oil}. Lay half of {tortillas} on them. Spread with the beans, then add the pepper, green onion and {cheddar}. Top with the other tortillas, press down and turn them over so both sides get some oil. Put the trays in the oven.', TRAYS],
    ] }, { hands: 2, steps: [['Cut the quesadillas', 'Take the trays out. They should be golden and crisp. Wait 1 minute, then cut each one into 4.']] }],
    serve: 'Heat them in the oven or a dry pan, so they get crisp again.',
  },
  chickpea_pitas: {
    short: 'chickpea patties', in: 'tray', max: 6,
    chop: [['onion', 'grated'], ['garlic', 'grated']],
    mix: ['Mix the yogurt sauce', 'Mix {greek_yogurt}, the juice of {lemon} and a pinch of salt. ' + JAR],
    blocks: [{ hands: 13, wait: 20, oven: 200, mind: 'Flip them carefully once, halfway', steps: [
      ['Mash the chickpeas', 'Pat the rinsed chickpeas dry and mash them with a fork until mostly smooth. Mix in {oats}, the onion, garlic, {cumin} and {=0.5 tsp} salt.'],
      ['Shape the patties', 'Shape the mix into {=6 patties} about 2 cm (¾ in) thick. Brush both sides with {olive_oil} and put them on an oven tray. Put the tray in the oven.'],
    ] }, { hands: 1, steps: [['Check the chickpea patties', 'Take the tray out. The patties should be golden and firm.']] }],
    serve: 'Fill warm pita with the patties, cucumber, tomato and the yogurt sauce.',
  },
  cauli_chickpea_traybake: {
    short: 'roasted cauliflower', in: 'tray', max: 4,
    chop: [['cauliflower', 'small florets'], ['garlic', 'chopped']],
    blocks: [{ hands: 4, wait: 25, oven: 220, mind: 'Turn everything once, halfway', steps: [
      ['Fill the trays', 'Put the cauliflower and the rinsed chickpeas on oven trays. Toss with {olive_oil}, the garlic, {paprika}, {cumin} and {=0.5 tsp} salt. Spread out in one layer and put the trays in the oven.', TRAYS],
    ] }, { hands: 2, steps: [['Finish the roasted cauliflower', 'Take the trays out. Toss {spinach} with the hot cauliflower, so it wilts a little.']] }],
    serve: 'Whisk the tahini with lemon juice, a pinch of salt and a little water, and pour it over.',
  },
  halloumi_traybake: {
    short: 'halloumi bake', in: 'tray', max: 4,
    chop: [['zucchini', 'chunks'], ['bell_pepper', 'chunks'], ['onion', 'chunks'], ['tomato', 'wedges']],
    blocks: [{ hands: 4, wait: 15, oven: 220, steps: [
      ['Fill the trays', 'Put the zucchini, peppers, onion, tomatoes and the rinsed chickpeas on oven trays. Toss with {olive_oil}, {paprika} and {=0.5 tsp} salt. Spread out and put the trays in the oven.', TRAYS],
    ] }, { hands: 4, wait: 13, oven: 220, steps: [['Add the halloumi', 'Take the trays out. Cut {halloumi} into slices about 1 cm (½ in) thick and lay them on the vegetables. Put the trays back in the oven.']] },
    { hands: 1, steps: [['Check the halloumi bake', 'Take the trays out. The halloumi should be golden at the edges.']] }],
    serve: 'Squeeze over some lemon.',
  },
  maple_mustard_pork: {
    short: 'maple mustard pork', in: 'tray', also: ['a large frying pan'], max: 4,
    chop: [['sweet_potato', 'chunks'], ['green_beans', 'trimmed'], ['garlic', 'finely chopped']],
    mix: ['Mix the maple glaze', 'Mix {mustard}, {maple}, a pinch of salt and pepper and the garlic you chopped for the maple mustard pork. Put a third of it in another cup, to brush on at the end.'],
    blocks: [{ hands: 11, wait: 6, oven: 220, pans: 1, steps: [
      ['Start the sweet potatoes', 'Put the sweet potatoes on oven trays. Toss with {olive_oil*0.5}, {paprika} and {=0.5 tsp} salt. Spread them out and put the trays in the oven.', TRAYS],
      ['Brown the pork', 'Pat {pork_tenderloin} dry and season with {=0.5 tsp} salt. Heat {olive_oil*0.5} in a large frying pan on medium-high heat for 1 minute. Brown the pork on all sides, 5 to 6 minutes. Turn off the heat.'],
    ] }, { hands: 4, wait: 15, oven: 220, steps: [['Add pork and green beans', 'Take the trays out. Push the sweet potatoes to the sides and add the green beans and the pork. Brush the pork with the bigger cup of glaze and put the trays back in the oven. Wash the brush.']] },
    { hands: 7, steps: [['Finish the maple mustard pork', 'Take the trays out. The pork should be 63°C (145°F) in the middle. Not yet? Give it 5 more minutes. Let it rest 5 minutes on a clean board, slice it and brush with the rest of the glaze.']] }],
    serve: 'Warm the pork gently, so it stays juicy.',
  },
  hot_honey_beef_bowl: {
    short: 'hot honey beef', in: 'tray', also: ['a large frying pan'], max: 6,
    chop: [['sweet_potato', 'cubes'], ['garlic', 'chopped']],
    mix: ['Make the hot honey', 'Warm {honey} with {chili_flakes} for 20 seconds in the microwave and stir. Keep it in a small jar.'],
    blocks: [{ hands: 16, wait: 13, oven: 220, pans: 1, mind: 'Turn the sweet potatoes once', steps: [
      ['Start the sweet potatoes', 'Put the sweet potatoes on oven trays. Toss with {olive_oil*0.5}, {paprika} and a pinch of salt. Spread them out and put the trays in the oven.', TRAYS],
      ['Brown the beef', 'Heat {olive_oil*0.5} in a large frying pan on medium-high heat for 1 minute. Add {lean_ground_beef} and break it up. Cook 8 minutes, until browned with no pink left.'],
      ['Season the beef', 'Stir in the garlic, {cumin}, {=0.25 tsp} salt and a pinch of pepper for 1 minute. Turn off the heat.'],
    ] }, { hands: 1, steps: [['Check the sweet potatoes', 'Take the trays out. The sweet potatoes should be soft inside and brown at the edges.']] }],
    serve: 'Add the cottage cheese, avocado and green onions, and drizzle with the hot honey.',
  },
  jerk_chicken: {
    short: 'jerk chicken', in: 'tray', also: ['a pot for the rice and beans'], max: 6, prep: 8,
    chop: [['garlic', 'chopped'], ['ginger', 'chopped']],
    meat: ['Make the jerk chicken', 'Blend {green_onion*0.5}, {allspice}, {thyme*0.5}, {chili_flakes}, {soy_sauce}, {brown_sugar}, {olive_oil}, the juice of {lime}, {=0.5 tsp} salt, and the garlic and ginger you chopped for the jerk chicken until smooth. Rub it all over {chicken_thigh}. {fridge}'],
    blocks: [{ hands: 10, wait: 18, oven: 220, pans: 1, waitPans: 1, mind: 'Leave the lid on the rice', due: 'Take the chicken out and turn off the rice.', steps: [
      ['Roast the jerk chicken', 'Lay the chicken on lined oven trays and put them in the oven. Wash your hands.', TRAYS],
      ['Start the rice and beans', 'Rinse {rice} in a sieve. Put it in a pot with the rinsed beans, {coconut_milk}, {=0.75 cup} water, {thyme*0.5} and {=0.5 tsp} salt. Bring to a boil (5 to 7 minutes), put the lid on and turn the heat to low.'],
    ] }, { hands: 3, steps: [['Check the jerk chicken', `Turn off the rice and leave its lid on for 5 minutes. Take the trays out. Cut the thickest piece of chicken: ${SAFE}.`]] }],
    serve: 'Scatter the sliced green onions on top.',
  },
  orange_chicken: {
    short: 'orange chicken', in: 'tray', also: ['a small pot', 'a frying pan with a lid'], max: 4, rice: true, prep: 7,
    chop: [['garlic', 'grated'], ['ginger', 'grated'], ['broccoli', 'small florets']],
    meat: ['Coat the chicken', 'Cut {chicken_breast} into 2.5 cm (1 in) cubes. Beat {eggs} in a bowl and toss the chicken in it with {=0.5 tsp} salt. Add {cornstarch*0.6667} and toss until every piece is coated. {fridge}'],
    blocks: [{ hands: 15, wait: 5, oven: 220, pans: 2, mind: 'Turn the chicken once', steps: [
      ['Roast the chicken', 'Brush oven trays with {olive_oil*0.5}. Spread the chicken out, without touching, and drizzle with {olive_oil*0.5}. Put the trays in the oven and wash your hands.', TRAYS],
      ['Make the orange sauce', 'Grate the zest of half of {orange}, then squeeze the juice of all of them into a small pot. Add the zest, {honey}, {soy_sauce}, the garlic and ginger and bring to a bubble. Mix {cornstarch*0.3333} with {=2 tbsp} cold water, stir it in and cook 1 minute, until thick. Turn off the heat.'],
      ['Steam the broccoli', 'Put the broccoli and {=3 tbsp} water in a frying pan. Put the lid on and cook 4 minutes, until bright green. Turn off the heat.'],
    ] }, { hands: 3, steps: [['Finish the orange chicken', `Take the trays out. Cut a big piece of chicken: ${SAFE}. Toss the chicken in the orange sauce.`]] }],
    serve: 'Scatter the sliced green onions on top.',
  },
  chicken_parm: {
    short: 'chicken parmesan', in: 'tray', also: PASTA_POT, max: 4, prep: 11,
    chop: [],
    meat: ['Coat the chicken', 'Slice each piece of {chicken_breast} in half through the middle, to make thin cutlets. Season with salt and pepper. Set up 3 plates: {flour}, then {eggs} (beaten), then {breadcrumbs} mixed with {parmesan*0.5} and {italian_seasoning}. Coat each cutlet in flour, egg and crumbs. {fridge}'],
    blocks: [{ hands: 4, wait: 13, oven: 220, pans: 1, waitPans: 1, due: 'Take the chicken out and add the cheese.', steps: [
      ['Bake the chicken', 'Brush oven trays with {olive_oil*0.5}. Lay the cutlets on them and drizzle with {olive_oil*0.5}. Put the trays in the oven and wash your hands.', TRAYS],
      WATER,
    ] }, { hands: 4, wait: 8, oven: 220, pans: 1, waitPans: 1, due: 'Take the chicken out and drain the pasta.', steps: [
      ['Add sauce and cheese', 'Take the trays out. Spoon {marinara*0.25} over the chicken and top with {mozzarella} and {parmesan*0.5}. Put the trays back in the oven.'],
      ['Cook the pasta', 'When the water boils, add {pasta} (spaghetti) and stir.'],
    ] }, { hands: 5, pans: 1, steps: [['Finish the chicken parmesan', `Take the trays out. Cut the thickest cutlet: ${SAFE}. Drain the pasta and warm it in its pot with {marinara*0.75} for 1 minute. Turn off the heat. Tear {basil} over the top.`]] }],
    serve: 'Heat it in the oven, so the chicken gets crisp again.',
  },
  eggplant_parm: {
    short: 'eggplant parmesan', in: 'tray', also: ['a baking dish'], max: 4,
    chop: [['eggplant', 'thick slices']],
    blocks: [{ hands: 17, wait: 20, oven: 220, mind: 'Turn the slices once, halfway', steps: [
      ['Set up 3 plates', 'Mix {flour} with {=0.5 tsp} salt on one plate. Beat {eggs} with {=1 tbsp} water on the second. Mix {breadcrumbs} with {parmesan*0.5} on the third.'],
      ['Coat the eggplant', 'Brush oven trays with {olive_oil*0.3334}. Dip each eggplant slice in the flour, then the egg, then the crumbs. Lay them on the trays and drizzle with {olive_oil*0.3334}. Put the trays in the oven.', TRAYS],
    ] }, { hands: 7, wait: 18, oven: 200, steps: [['Layer the eggplant parmesan', 'Take the trays out and turn the oven down to 200°C (400°F). In a baking dish, layer a third of {marinara}, half the eggplant, another third of the sauce, half of {fresh_mozzarella} (torn) and {basil*0.5}. Add the rest of the eggplant, sauce and mozzarella, then {parmesan*0.5}. Put the dish in the oven.', 'Use 2 baking dishes if one gets too full.']] },
    { hands: 2, steps: [['Check the eggplant parmesan', 'Take the dish out. It should be bubbling and golden in spots. Tear {basil*0.5} over the top. Let it stand 5 minutes before you cut it.']] }],
    serve: 'Toss the romaine with the red wine vinegar and the rest of the oil, for a salad on the side.',
  },
  veggie_frittata: {
    short: 'frittata', in: 'pan', panNote: 'oven-safe', max: 4,
    chop: [['mushrooms', 'sliced'], ['green_onion', 'sliced']],
    blocks: [{ hands: 13, wait: 13, oven: 200, steps: [
      ['Beat the eggs', 'Beat {eggs} with {=0.25 tsp} salt and a pinch of pepper.'],
      ['Cook the mushrooms', 'Heat {olive_oil} in a large oven-safe frying pan on medium heat for 1 minute. Cook the mushrooms 5 to 6 minutes, until golden. Stir in {spinach} for 1 minute, until it wilts.'],
      ['Add eggs and feta', 'Pour in the eggs. Scatter {feta} and the green onion on top. Cook 2 minutes without stirring, then put the pan in the oven.'],
    ] }, { hands: 2, steps: [['Check the frittata', 'Take the pan out with oven mitts: the handle is hot. The middle should be set. Still runny? Give it 3 more minutes. Cut it into wedges.']] }],
    serve: 'Good cold, or warmed up.',
  },
  chicken_enchiladas: {
    short: 'enchiladas', in: 'pan', also: ['a baking dish'], max: 6,
    chop: [['onion', 'small pieces']],
    meat: ['Cut the chicken', 'Cut {chicken_breast} into small cubes, about 1 cm (½ in). Toss with {cumin} and {=0.5 tsp} salt. {fridge}'],
    blocks: [{ hands: 20, wait: 18, oven: 200, steps: [
      ['Make the filling', 'Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Cook the onion 3 minutes. Add the chicken and cook 6 to 7 minutes, until no pink is left inside. Stir in the rinsed beans and turn off the heat.'],
      ['Roll the enchiladas', 'Spread a little of {enchilada_sauce} in a baking dish. Warm {tortillas} 20 seconds in the microwave. Fill them with the chicken and half of {cheddar}. Roll them up and lay them in the dish, seam side down.', 'Use 2 baking dishes.'],
      ['Top and bake', 'Pour the rest of the sauce over, right to the ends. Scatter the rest of the cheddar on top. Put the dish in the oven.'],
    ] }, { hands: 1, steps: [['Check the enchiladas', 'Take the dish out. It should be bubbling, with golden cheese.']] }],
    serve: 'Top with sour cream and chopped cilantro.',
  },
  cottage_pie: {
    short: 'cottage pie', in: 'pan', pans: 2, also: ['a pot for the potatoes', 'a baking dish'], max: 6,
    chop: [['potato', 'chunks'], ['onion', 'finely chopped'], ['carrot', 'finely chopped'], ['garlic', 'chopped']],
    blocks: [{ hands: 20, wait: 9, mind: 'Stir the beef once. The potatoes keep bubbling', steps: [
      ['Boil the potatoes', 'Put the potatoes in a large pot, cover with cold water and add 1 tsp salt. Turn the heat to high. When they boil, turn it down to medium.'],
      ['Brown the beef', 'Cook {ground_beef} in a large, deep frying pan on medium-high heat 7 minutes, breaking it up, until no pink is left. Spoon off extra fat.'],
      ['Add the vegetables', 'Add the onion and carrots and cook 5 minutes, until soft. Stir in the garlic, {tomato_paste} and {flour} for 1 minute.'],
      ['Simmer the gravy', 'Add {broth} and {worcestershire}. When it bubbles, turn the heat to low.'],
    ] }, { hands: 10, wait: 18, oven: 200, steps: [
      ['Mash the potatoes', 'Poke a potato: it should be very soft. Drain and mash with {butter}, {milk} and {=0.5 tsp} salt.'],
      ['Build the cottage pie', 'Stir {frozen_peas}, {=0.5 tsp} salt and a pinch of pepper into the beef and turn off the heat. Tip it into a baking dish and spread the mash on top. Sprinkle with {cheddar} and put it in the oven.'],
    ] }, { hands: 1, steps: [['Check the cottage pie', 'Take the dish out. It should be golden on top and bubbling at the edges.']] }],
    serve: 'Good as it is.',
  },
  lentil_shepherds_pie: {
    short: 'lentil pie', in: 'pan', pans: 2, also: ['a pot for the sweet potatoes', 'a baking dish'], max: 6,
    chop: [['sweet_potato', 'chunks'], ['onion', 'finely chopped'], ['carrot', 'finely chopped'], ['garlic', 'chopped']],
    blocks: [{ hands: 16, wait: 14, mind: 'Stir the lentils every 5 minutes. The sweet potatoes keep bubbling', steps: [
      ['Boil the sweet potatoes', 'Put the sweet potatoes in a large pot, cover with cold water and add 1 tsp salt. Turn the heat to high. When they boil, turn it down to medium.'],
      ['Soften the vegetables', 'Heat {olive_oil*0.5} in a large, deep frying pan on medium heat for 1 minute. Add the onion and carrots and cook 6 minutes, until soft. Stir in the garlic and {paprika} for 1 minute.'],
      ['Add the lentils', 'Add the rinsed lentils, {canned_tomato} and {broth}. When it bubbles, turn the heat to low.'],
    ] }, { hands: 9, wait: 15, oven: 200, steps: [
      ['Mash the sweet potatoes', 'Poke a sweet potato: it should be very soft. Drain well and mash with {olive_oil*0.5} and a pinch of salt.'],
      ['Build the lentil pie', 'Stir {frozen_peas}, {=0.5 tsp} salt and a pinch of pepper into the lentils and turn off the heat. Tip them into a baking dish, spread the mash on top and put it in the oven.'],
    ] }, { hands: 1, steps: [['Check the lentil pie', 'Take the dish out. The top should start to brown.']] }],
    serve: 'Good as it is.',
  },
  stuffed_peppers: {
    short: 'stuffed peppers', in: 'tray', also: ['a pot for the filling'], max: 6,
    chop: [['bell_pepper', 'halved']],
    blocks: [{ hands: 7, wait: 15, pans: 1, mind: LIDON, steps: [
      ['Cook the rice for the filling', 'Rinse {rice} in a sieve. Put it in a pot with {=0.6667 cup} water and a pinch of salt. Bring to a boil (4 to 6 minutes), put the lid on and turn the heat to low.'],
    ] }, { hands: 9, wait: 30, oven: 200, steps: [
      ['Mix the filling', 'Turn off the rice. Stir in the rinsed beans, {corn}, {salsa}, {cumin}, {chili_powder} and {=0.5 tsp} salt.'],
      ['Fill the peppers', 'Pull the seeds out of the peppers. Rub them with {olive_oil} and a pinch of salt. Put them on an oven tray, cut side up, and press the filling in. Cover loosely with foil and put the tray in the oven.'],
    ] }, { hands: 1, steps: [['Check the stuffed peppers', 'Take the tray out. The peppers should be tender. Still firm? Give them 5 more minutes.']] }],
    serve: 'Top with sliced avocado.',
  },
  turkey_zucchini_boats: {
    short: 'zucchini boats', in: 'pan', also: ['an oven tray'], max: 4,
    chop: [['zucchini', 'halved'], ['onion', 'small pieces'], ['garlic', 'chopped']],
    blocks: [{ hands: 20, wait: 17, oven: 200, steps: [
      ['Scoop out the zucchini', 'Scoop the soft middle out of the zucchini halves with a spoon and chop it. Put the halves on an oven tray, cut side up.'],
      ['Cook the filling', 'Heat {olive_oil} in a large frying pan on medium-high heat for 1 minute. Cook {ground_turkey} and the onion 7 minutes, breaking it up, until no pink is left. Add the garlic and the chopped zucchini middle for 2 minutes.'],
      ['Thicken the filling', 'Add {canned_tomato} and {=0.5 tsp} salt. Simmer 3 minutes, until thick. Turn off the heat.'],
      ['Fill the zucchini boats', 'Spoon the filling into the zucchini. Top with {mozzarella} and {parmesan} and put the tray in the oven.'],
    ] }, { hands: 1, steps: [['Check the zucchini boats', 'Take the tray out. The zucchini should be tender and the cheese golden.']] }],
    serve: 'Good as it is.',
  },
  cauli_mac: {
    short: 'cauliflower mac', in: 'pot', also: ['a baking dish'], max: 4,
    chop: [['cauliflower', 'small florets'], ['garlic', 'grated']],
    blocks: [{ hands: 23, wait: 13, oven: 200, steps: [
      ['Boil the cauliflower', 'Bring a large pot of water with 1 tsp salt to a boil (8 to 10 minutes). Cook the cauliflower 6 minutes, until just tender. Drain it very well.'],
      ['Make the cheese sauce', 'In the same pot on low heat, stir {butter}, {cream_cheese}, {cream} and the garlic about 2 minutes, until smooth. Stir in {cheddar*0.6667} until melted. Add a pinch of salt and pepper and turn off the heat.'],
      ['Fill the baking dish', 'Stir in the cauliflower and tip it into a baking dish. Top with {cheddar*0.3333} and {parmesan}. Put the dish in the oven.'],
    ] }, { hands: 1, steps: [['Check the cauliflower mac', 'Take the dish out. It should be bubbly and golden.']] }],
    serve: 'Good as it is.',
  },
  dumpling_bake: {
    short: 'dumpling bake', in: 'dish', max: 4,
    chop: [['broccoli', 'small florets'], ['ginger', 'grated'], ['garlic', 'grated']],
    blocks: [{ hands: 6, wait: 15, oven: 200, steps: [
      ['Fill the baking dish', 'In a baking dish, mix {broth}, {soy_sauce}, {sesame_oil}, the ginger and garlic. Stir in the broccoli and {edamame}.', 'Use 2 baking dishes, so the dumplings fit in one layer.'],
      ['Add the dumplings', 'Lay {dumplings} on top, still frozen, in one layer. Cover tightly with foil and put the dish in the oven.'],
    ] }, { hands: 1, wait: 12, oven: 200, steps: [['Take the foil off', 'Take the foil off the dumpling bake (careful, hot steam) and put it back in the oven.']] },
    { hands: 1, steps: [['Check the dumpling bake', 'Take the dish out. The dumplings should have golden edges and be piping hot inside. Spoon over {chili_crisp}.']] }],
    serve: 'Scatter the sliced green onions on top.',
  },

  /* ----- Salads: chopped with everything else, no cooking ----- */
  chickpea_salad: {
    short: 'chickpea salad', in: 'bowl', max: 8,
    chop: [['cucumber', 'small cubes'], ['tomato', 'small cubes'], ['onion', 'finely chopped']],
    blocks: [{ hands: 5, steps: [
      ['Mix the chickpea salad', 'In a big bowl, mix the rinsed chickpeas, cucumber, tomato, onion, the juice of {lemon}, {olive_oil}, {=0.25 tsp} salt and a pinch of pepper. Taste, then put it in the fridge.'],
    ] }],
    serve: 'Crumble over the feta. No need to heat it.',
  },
  dense_bean_salad: {
    short: 'bean salad', in: 'bowl', max: 8,
    chop: [['cucumber', 'small cubes'], ['red_onion', 'sliced'], ['sun_dried_tomatoes', 'chopped'], ['olives', 'chopped'], ['parsley', 'chopped'], ['garlic', 'grated']],
    blocks: [{ hands: 7, steps: [
      ['Make the dressing', 'In your biggest bowl, mix {olive_oil}, {red_wine_vinegar}, the juice of {lemon}, the garlic, {=0.25 tsp} salt and a pinch of pepper. Stir in the red onion.'],
      ['Mix the bean salad', 'Add the rinsed chickpeas and white beans, the cucumber, sun-dried tomatoes, olives and parsley. Toss well. Crumble in {feta}, toss gently and put it in the fridge.'],
    ] }],
    serve: 'Give it a stir. No need to heat it.',
  },
  tuna_chickpea: {
    short: 'tuna salad', in: 'bowl', max: 6,
    chop: [['cucumber', 'small cubes'], ['tomato', 'small cubes']],
    blocks: [{ hands: 6, steps: [
      ['Mix the tuna salad', 'In a big bowl, mix the juice of {lemon}, {olive_oil}, {=0.5 tsp} salt and a pinch of pepper. Drain {tuna} and add it with the rinsed chickpeas, cucumber and tomato. Toss and put it in the fridge.'],
    ] }],
    serve: 'Toss with the sliced romaine. No need to heat it.',
  },
  tuna_wrap: {
    short: 'tuna filling', in: 'bowl', max: 6,
    chop: [],
    blocks: [{ hands: 4, steps: [
      ['Mix the tuna filling', 'Open {tuna} and press out all the liquid. Mix it in a bowl with {mayo}, the juice of {lemon} and a pinch of pepper. Put it in the fridge.'],
    ] }],
    serve: 'Roll it up in tortillas with romaine and sliced tomato.',
  },
};
