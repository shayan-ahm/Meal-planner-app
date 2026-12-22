// Meal prep facts for every recipe: how it keeps, how to reheat it, what to add on the day.
// Times never go past the US official charts (foodsafety.gov): cooked leftovers 3 to 4 days in the
// fridge, soups and stews 2 to 3 months in the freezer. We are stricter for fish and shellfish
// (2 days) and for dishes stored with rice (3 days).

/** 2 = made for meal prep, 1 = keeps fine, 0 = best eaten fresh. */
export type PrepLevel = 0 | 1 | 2;
/** How to warm it up. 'cold' = eat straight from the fridge. */
export type Reheat = 'pan' | 'micro' | 'oven' | 'cold';
/** What can be done ahead for meals that are best fresh. */
export type Ahead = 'chop' | 'sauce' | 'marinate' | 'base' | 'grain' | 'coat' | '';

export type PrepFact = {
  level: PrepLevel;
  /** days in the fridge, counted from the day it is cooked */
  days: number;
  /** months in the freezer, 0 = don't freeze */
  freeze: number;
  heat: Reheat;
  /** ingredients to keep apart and add when eating */
  fresh: string[];
  ahead: Ahead;
};

// id: 'level days freeze heat fresh,ingredients ahead'  ('-' = none)
const RAW: Record<string, string> = {
  // Breakfast
  oats: '2 3 0 cold banana -', chia_protein_oats: '2 3 0 cold berries -', baked_oats: '2 4 2 micro - -',
  egg_bites: '2 4 2 micro - -', bacon_egg_muffins: '2 4 2 micro - -', breakfast_burritos: '2 3 2 micro - -',
  banana_pancakes: '1 3 2 micro berries -', french_toast: '1 3 2 pan berries,maple -', chicken_congee: '1 3 0 pan green_onion -',
  sweet_potato_hash: '1 3 0 pan eggs -', scramble: '0 3 0 pan - chop', yogurt: '0 3 0 cold oats,berries chop',
  berry_smoothie: '0 1 0 cold - chop', tofu_scramble: '1 3 0 pan bread -', shakshuka: '0 3 0 pan eggs base', menemen: '0 3 0 pan - base',
  chilaquiles: '0 2 0 oven - chop', ham_cheese_omelette: '0 3 0 pan - chop',
  // Soups, stews, chilis and curries
  turkey_chili: '2 4 3 micro cheddar -', bean_chili: '2 4 3 micro - -', chili_con_carne: '2 3 3 micro cheddar,sour_cream -',
  curry: '2 3 3 micro cilantro -', chana_masala: '2 3 3 micro cilantro -', coconut_dal: '2 3 3 micro - -',
  tofu_tikka: '2 3 2 micro - -', butter_chicken: '2 3 3 micro cilantro -', aloo_gobi: '2 4 0 micro pita,cilantro -',
  palak_paneer: '2 3 2 micro - -', beef_keema: '2 3 3 micro cilantro -', misir_wot: '2 3 3 micro - -',
  chickpea_sweet_potato_stew: '2 4 3 micro - -', eggplant_chickpea_stew: '2 4 3 micro - -', beef_goulash: '2 4 0 micro greek_yogurt -',
  khoresh_bademjan: '2 3 3 micro - -', ghormeh_sabzi: '2 3 3 micro - -', lamb_tagine: '2 4 3 micro cilantro -',
  adasi: '2 4 3 micro pita,lemon -', minestrone: '2 4 2 micro - -', sausage_bean_kale_soup: '2 4 3 micro parmesan -',
  chicken_soup: '1 4 2 micro - -', broccoli_cheddar_soup: '1 4 0 pan - -', tomato_soup_grilled_cheese: '1 4 3 pan bread,cheese_slices,butter -',
  coconut_soup: '1 4 0 pan cilantro -', pork_noodle_soup: '1 3 0 pan rice_noodles,eggs,green_onion -',
  tofu_coconut_curry_keto: '1 4 0 pan - -', green_curry: '1 3 0 pan basil,lime -', green_curry_cauli_rice: '1 3 0 pan basil,lime -',
  zereshk_polo: '2 3 3 micro - -', chicken_adobo: '2 3 3 micro green_onion -', jerk_chicken: '2 3 3 micro green_onion -',
  mapo_tofu: '1 3 0 pan green_onion -',
  // Rice, grain and bean dishes
  jollof_rice: '2 3 3 micro - -', spanish_chicken_rice: '2 3 2 micro lemon -', chicken_biryani: '2 3 3 micro - -',
  mujadara: '2 3 2 micro cucumber,tomato,parsley,lemon -', beef_burrito_skillet: '2 3 3 micro green_onion -', quinoa_skillet: '2 4 2 micro avocado,cilantro -',
  stuffed_peppers: '2 3 2 oven avocado -', burrito_bowl: '2 3 2 micro avocado,lime,cilantro -', mushroom_rice: '1 3 0 pan - -',
  fried_rice: '1 3 2 pan - -', teriyaki_chicken: '2 3 2 micro green_onion -', beef_bulgogi: '2 3 3 micro cucumber,carrot,green_onion -',
  beef_broccoli: '2 3 2 micro green_onion -', cashew_chicken: '1 3 0 micro cashews -', peanut_chicken: '1 3 0 micro - -',
  orange_chicken: '1 3 0 oven green_onion -', sweet_sour_pork: '1 3 2 micro - -', tofu_stirfry: '1 3 0 pan green_onion -',
  tempeh_broccoli: '1 3 0 pan green_onion -', gochujang_tofu: '1 3 0 oven cucumber,green_onion -', pad_kra_pao: '1 3 2 pan eggs,basil -',
  oyakodon: '0 3 0 pan - chop', bibimbap: '1 3 0 pan eggs -', lomo_saltado: '0 3 0 pan - chop', huevos_bowls: '0 3 0 pan eggs,avocado grain',
  joojeh_kabab: '1 3 2 micro - -', kabab_koobideh: '1 3 3 micro tomato -', kuku_sabzi: '1 4 0 cold cucumber,greek_yogurt,pita -',
  hot_honey_beef_bowl: '2 4 0 micro cottage_cheese,avocado,green_onion -', lemon_chicken_quinoa: '2 4 0 cold feta -', chickpea_shawarma_bowls: '1 4 0 cold tahini,lemon -',
  greek_turkey_bowls: '1 4 0 micro romaine,cucumber,tomato,greek_yogurt,lemon -', steak_bowl: '0 3 0 cold avocado,cucumber,tomato grain',
  egg_roll_bowl: '2 4 0 micro green_onion -', turkey_sweet_potato_skillet: '2 4 2 micro feta -', cabbage_roll_skillet: '2 4 3 micro greek_yogurt,parsley -',
  fajita_cauli_bowl: '1 4 0 micro avocado,lime,cilantro,salsa -', shrimp_cauli_fried_rice: '0 2 0 pan - chop',
  // Pasta and noodles
  bolognese: '2 4 3 micro parmesan -', lentil_bolognese: '2 4 3 micro - -', meatballs: '2 4 3 micro - -', vegan_chili_mac: '2 4 2 micro - -',
  skillet_lasagna: '2 4 2 micro - -', turkey_zoodle_bolognese: '1 4 3 micro zucchini -', tomato_pasta: '1 4 0 micro parmesan -',
  pesto_pasta: '1 4 0 cold - -', baked_feta_pasta: '1 4 0 micro - -', stroganoff: '1 4 0 pan - -', beef_stroganoff: '1 4 0 pan parsley -',
  chicken_alfredo: '0 3 0 pan - chop', tuscan_chicken: '1 4 0 pan - -', cottage_cheese_pasta: '1 4 0 pan - -', turkish_pasta: '1 4 0 pan greek_yogurt,parsley,lemon -',
  carbonara: '0 3 0 pan - chop', mac_and_cheese: '1 4 2 oven - -', shrimp_scampi: '0 2 0 pan - chop', shrimp_pad_thai: '0 2 0 pan - sauce',
  peanut_noodles: '0 2 0 cold - sauce', tofu_noodles: '1 3 0 pan green_onion -', edamame_noodles: '2 3 0 cold lime -', egg_noodle_stirfry: '1 3 0 pan - -',
  lemongrass_bun: '1 3 0 cold romaine,mint,peanuts -',
  // Bakes and roasts
  cottage_pie: '2 4 3 oven - -', lentil_shepherds_pie: '2 4 3 oven - -', chicken_enchiladas: '2 4 3 oven sour_cream,cilantro -', eggplant_parm: '2 4 2 oven romaine,red_wine_vinegar -',
  chicken_parm: '1 4 2 oven - -', turkey_zucchini_boats: '1 4 0 oven - -', veggie_frittata: '2 4 0 cold - -', cauli_mac: '1 4 0 oven - -',
  sheet_chicken: '2 4 0 oven lemon -', fajitas: '2 4 0 micro tortillas,lime,salsa -', harissa_chicken_veg: '2 4 0 oven parsley,lemon -',
  sheet_shawarma_chicken: '2 4 0 micro cucumber,tomato,parsley,tahini,lemon -', lemon_chicken_cauli: '1 4 0 oven feta,lemon -', caprese_chicken: '1 4 0 oven - -',
  maple_mustard_pork: '1 4 0 oven - -', cauli_chickpea_traybake: '1 4 0 oven tahini,lemon -', halloumi_traybake: '1 3 0 oven lemon -', dumpling_bake: '1 3 0 oven green_onion -',
  swedish_meatballs: '1 4 2 pan - -', margherita_pizza: '0 3 0 oven - sauce',
  // Air fryer
  af_chicken: '1 4 0 oven lemon -', bbq_chicken_af: '2 4 0 micro - -', af_tenders: '1 4 2 oven - coat', af_salmon: '0 2 0 micro - grain',
  cod_af: '0 2 0 oven - chop', fish_and_chips: '0 2 0 oven - coat', fish_tacos: '0 2 0 oven - coat',
  // Fish and seafood
  salmon: '0 2 0 micro - grain', salmon_sheet: '0 2 0 oven - chop', pesto_salmon_zucchini: '0 2 0 oven - chop', miso_salmon: '0 2 0 oven - sauce',
  salmon_rice_bowl: '0 2 0 micro avocado,cucumber grain', salmon_pineapple_salsa: '0 2 0 micro avocado chop', poke_bowls: '0 2 0 cold avocado grain',
  cod_chickpeas: '0 2 0 pan - chop', med_cod_olives: '0 2 0 pan - base', shrimp_tacos: '0 2 0 pan - chop', honey_garlic_shrimp: '0 2 0 pan - sauce',
  sesame_shrimp_broccoli: '0 2 0 pan - sauce', garlic_shrimp_zucchini: '0 2 0 pan - chop', chili_crisp_shrimp: '0 2 0 cold - chop', summer_rolls: '0 1 0 cold - sauce',
  // Skillets and meat
  chicken_mushroom: '1 4 0 pan - -', creamy_garlic_chicken: '1 4 0 pan - -', pork_mushroom_cream: '1 4 0 pan - -', pesto_chicken_zoodles: '0 3 0 pan - chop',
  zoodle_alfredo: '0 3 0 pan - chop', steak_bites: '0 3 0 pan - chop', steak_mushrooms_spinach: '0 3 0 pan - chop', steak_chimichurri: '0 3 0 pan - sauce',
  honey_garlic_pork_chops: '1 4 0 pan - -', pork_schnitzel: '0 3 0 oven - coat',
  // Tacos, wraps and burgers
  chicken_tinga: '2 4 3 micro avocado,cabbage,corn_tortillas,sour_cream,lime,cilantro -', beef_tacos: '2 4 3 micro tortillas,cabbage,cheddar,lime,salsa -', pork_tacos: '1 4 2 pan tortillas,cilantro,onion,lime -',
  tempeh_tacos: '1 4 0 pan tortillas,cabbage,avocado,lime,salsa -', sweet_tacos: '1 4 0 oven tortillas,avocado,feta,lime,cilantro -', quesadilla: '1 3 2 oven - -',
  lentil_sloppy_joes: '2 4 3 micro burger_buns,cabbage -', beef_kofta: '1 4 3 pan pita,cucumber,tomato -', greek_pitas: '1 4 0 pan pita,cucumber,tomato -',
  chickpea_pitas: '1 4 2 oven pita,cucumber,tomato -', beef_larb: '1 4 0 pan romaine,cucumber,cilantro -', tofu_lettuce_wraps: '1 4 0 pan romaine,cucumber -',
  smash_burgers: '0 3 0 oven - sauce', burger_lettuce_wraps: '0 3 0 oven - chop', tuna_wrap: '1 3 0 cold romaine,tomato,tortillas -',
  chicken_salad_wraps: '2 3 0 cold avocado,romaine -',
  // Salads
  chickpea_salad: '2 4 0 cold feta -', dense_bean_salad: '2 4 0 cold - -', tuna_chickpea: '1 3 0 cold romaine -', thai_chicken_salad: '1 4 0 cold peanut_butter -',
  chicken_caesar: '0 3 0 cold romaine,bread sauce', burger_salad: '1 4 0 micro romaine,tomato,mayo,cheddar,cucumber,paprika,lemon -', halloumi_quinoa_salad: '0 3 0 cold halloumi grain',
  halloumi_greek_salad: '0 3 0 cold halloumi chop', nicoise_salad: '1 3 0 cold romaine -', fattoush_chicken: '0 3 0 cold pita,romaine sauce',
  // Snacks and desserts
  pb_toast: '0 1 0 cold - -', avo_toast: '0 1 0 cold - -', roast_chickpeas: '1 3 0 cold - -', hummus_plate: '1 4 0 cold pita -',
  sholeh_zard: '2 3 0 cold - -', apple_crumble: '1 4 3 oven greek_yogurt -', lava_cakes: '0 2 0 oven - -', tiramisu: '1 3 0 cold - -',
  choc_avocado_mousse: '0 2 0 cold - -', yogurt_bark: '2 0 2 cold - -',
};

const cache: Record<string, PrepFact> = {};
export function prepFact(id: string): PrepFact | null {
  if (cache[id]) return cache[id];
  const raw = RAW[id];
  if (!raw) return null;
  const [l, d, f, heat, fresh, ahead] = raw.split(' ');
  return (cache[id] = {
    level: Number(l) as PrepLevel, days: Number(d), freeze: Number(f), heat: heat as Reheat,
    fresh: fresh === '-' ? [] : fresh.split(','), ahead: (ahead === '-' ? '' : ahead) as Ahead,
  });
}
export const PREP_IDS = Object.keys(RAW);
