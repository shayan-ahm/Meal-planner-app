// Writes the English recipe text that translators work from, in groups of 25 recipes:
// scripts/i18n/source/recipes-01.json … and ingredients.json. Amounts in steps become {0}, {1}…
// Run: npx tsx scripts/i18n/source.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { ABOUT, INGREDIENTS, RECIPES, SUBS } from '../../src/data/recipes';
import { STEP_TITLES } from '../../src/data/steps';
import { stepTemplate } from '../../src/lib/amounts';

mkdirSync('scripts/i18n/source', { recursive: true });
const all = RECIPES.map((r) => ({ id: r.id, n: r.n, s: r.s.map(stepTemplate), t: STEP_TITLES[r.id] || [], a: ABOUT[r.id]?.[0] || '', p: ABOUT[r.id]?.[1] || '' }));
for (let k = 0; k * 25 < all.length; k++) {
  const part = Object.fromEntries(all.slice(k * 25, k * 25 + 25).map(({ id, ...x }) => [id, x]));
  writeFileSync(`scripts/i18n/source/recipes-${String(k + 1).padStart(2, '0')}.json`, JSON.stringify(part, null, 1) + '\n');
}
// Ingredients: [name, counted one by one?]
const ing = Object.fromEntries(Object.entries(INGREDIENTS).map(([id, a]) => [id, a[1] ? a[0] : `${a[0]} (counted)`]));
writeFileSync('scripts/i18n/source/ingredients.json', JSON.stringify(ing, null, 1) + '\n');
const subs = Object.fromEntries(Object.entries(SUBS).map(([id, t]) => [id, t.split(/, | or /)]));
writeFileSync('scripts/i18n/source/subs.json', JSON.stringify(subs, null, 1) + '\n');
console.log(all.length, 'recipes', Object.keys(ing).length, 'ingredients', Object.keys(subs).length, 'subs');
