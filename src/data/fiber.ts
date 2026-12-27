// Fiber and sugar (grams) per ingredient unit, same units as NUTRITION. Rough estimates from USDA averages.
export const FIBER_SUGAR: Record<string, [number, number]> = {
  eggs: [0, 0.2], tofu: [0.3, 0.2], milk: [0, 12], greek_yogurt: [0, 8], cheddar: [0, 0.5], parmesan: [0, 0.9], feta: [0, 4],
  onion: [1.9, 4.7], garlic: [0.1, 0], ginger: [0.1, 0.1], bell_pepper: [2.5, 5], broccoli: [2.4, 1.5], spinach: [0.6, 0.1],
  tomato: [1.5, 3.2], cucumber: [1.5, 5], carrot: [1.7, 3], potato: [10, 4], sweet_potato: [4, 7], romaine: [13, 7],
  lime: [1.9, 1.1], lemon: [1.6, 1.5], cilantro: [1.2, 0.4], green_onion: [2.6, 2.3], avocado: [10, 0.7], banana: [3.1, 14],
  berries: [4, 12], bread: [1.5, 2], tortillas: [1.5, 1], rice: [2.4, 0.2], pasta: [0.9, 0.8], oats: [8, 1],
  black_beans: [18, 1], chickpeas: [17, 6], canned_tomato: [5, 15], coconut_milk: [5, 8], curry_paste: [0.5, 1],
  peanut_butter: [1, 1.5], frozen_peas: [7, 6], soy_sauce: [0.1, 0.1], honey: [0, 17], cumin: [0.2, 0], chili_powder: [0.9, 0.2],
  quinoa: [12, 1], lentils: [20, 4], rice_noodles: [0.5, 0], zucchini: [2, 5], cauliflower: [2, 2], corn: [3.6, 7],
  mozzarella: [0, 1], pita: [1.3, 0.5], salsa: [4, 10], bbq_sauce: [0.1, 6], broth: [0, 1], paprika: [0.8, 0.2],
  mushrooms: [0.3, 0.5], kale: [1.1, 0.3], cabbage: [2, 3], pineapple: [2.3, 16], cashews: [4.6, 8], breadcrumbs: [5, 6],
  green_beans: [3, 3.3], hummus: [15, 0.7], garam_masala: [0.4, 0], tempeh: [0.5, 0], edamame: [8, 3.4], eggplant: [15, 13],
  halloumi: [0, 0.5], cream_cheese: [0, 1], cream: [0, 6.5], olives: [4, 0], tahini: [1.4, 0], maple: [0, 12], paneer: [0, 0.5],
  turmeric: [0.7, 0.1], parsley: [2, 0.5], dill: [0.4, 0],
  flour: [0.2, 0], cornstarch: [0.1, 0], marinara: [4, 12], orange: [3.1, 12], enchilada_sauce: [3, 5], sun_dried_tomatoes: [6.4, 17], sour_cream: [0, 8], egg_noodles: [0.7, 0.5], burger_buns: [1, 3.5], cheese_slices: [0, 0.1], pickles: [1.5, 1.8], ketchup: [0.1, 4], mustard: [0.2, 0.1], tomato_paste: [0.6, 1.9], worcestershire: [0, 1.7], ricotta: [0, 0.7], basil: [0.3, 0], kidney_beans: [17, 1], bean_sprouts: [1.9, 4.1], peanuts: [11.7, 6], fish_sauce: [0, 0.7], tamarind: [0.3, 3.5], brown_sugar: [0, 13.4], naan: [2, 3], fresh_mozzarella: [0, 0.3], celery: [0.6, 0.5], cannellini: [16, 1], green_curry_paste: [0.5, 1], italian_seasoning: [0.4, 0],
  lean_ground_beef: [0, 0], cottage_cheese: [0, 8], chili_flakes: [0.6, 0.2], kimchi: [2.4, 1.6], nori: [0.3, 0], broccolini: [6, 3], red_wine_vinegar: [0, 0], rice_vinegar: [0, 0], chicken_sausage: [0, 1], bok_choy: [4.5, 5], miso: [0.9, 1.1], gochujang: [0.5, 4], harissa: [0.6, 1], chia: [4.1, 0], dumplings: [0.3, 0.4], red_onion: [1.9, 4.7], chili_crisp: [0.5, 0.5],
  stew_beef: [0, 0], lamb_shoulder: [0, 0], dried_lime: [0.5, 0.3], fenugreek: [0.4, 0], barberries: [1, 3], berbere: [0.6, 0.2], allspice: [0.4, 0], thyme: [0.4, 0], curry_powder: [0.7, 0.1], mint: [1.2, 0], chili_bean_paste: [0.8, 0.5], oyster_sauce: [0, 1], bay_leaves: [0, 0], chipotle: [0.8, 0.8], corn_tortillas: [1.5, 0.2], cinnamon: [1.4, 0], dried_apricots: [9.5, 69], couscous: [8.7, 0], rice_paper: [0, 0], sumac: [0.8, 0], lemongrass: [0, 0], green_lentils: [30, 4], ham: [0, 0.8], almond_milk: [0.5, 0], baking_powder: [0, 0], sugar: [0, 12.6], rosewater: [0, 0.5], pistachios: [0.75, 0.6], apples: [4.4, 19], dark_chocolate: [3, 7], ladyfingers: [0.1, 4], mascarpone: [0, 1], instant_coffee: [0, 0], cocoa: [1.8, 0.1], vanilla: [0, 0.5]
};

/** Added sugar (grams) per unit: sweeteners and sweet sauces only. Natural sugar in fruit, milk and vegetables isn't counted. */
export const ADDED_SUGAR: Record<string, number> = { honey: 17, maple: 12, bbq_sauce: 6, ketchup: 3.5, brown_sugar: 13.4, gochujang: 4, oyster_sauce: 1, sugar: 12.6, dark_chocolate: 7, ladyfingers: 4 };
