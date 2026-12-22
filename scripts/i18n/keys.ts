// Lists every piece of app text that goes through t(), so translations can be checked for gaps.
// Run: npx tsx scripts/i18n/keys.ts  (writes scripts/i18n/keys.json)
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AISLES, AVOID, CUISINES, EQUIPMENT, PROTEINS } from '../../src/data/recipes';

const keys = new Set<string>();
const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []; });
const str = `'((?:[^'\\\\]|\\\\.)*)'`;
for (const f of files('src')) {
  if (f.includes('/i18n/')) continue;
  const s = readFileSync(f, 'utf8');
  // t('..'), tr('..'), tx('..'), tn(n, '..', '..') and t(cond ? '..' : '..'): every quoted text in the call,
  // leaving out the {…} of values filled in.
  for (const m of s.matchAll(/\b(?:t|tr|tx|tn)\(/g)) {
    let depth = 0, k = m.index! + m[0].length - 1, q = '';
    for (; k < s.length; k++) {
      const c = s[k];
      if (q) { if (c === '\\') k++; else if (c === q) q = ''; continue; }
      if (c === "'" || c === '`') q = c;
      else if (c === '(' || c === '{') depth++;
      else if ((c === ')' || c === '}') && --depth === 0) break;
    }
    let arg = s.slice(m.index! + m[0].length, k);
    // Drop the values object: from ", {" that sits outside quotes to the end.
    let cut = -1; q = '';
    for (let j = 0, d = 0; j < arg.length; j++) {
      const c = arg[j];
      if (q) { if (c === '\\') j++; else if (c === q) q = ''; continue; }
      if (c === "'" || c === '`') q = c;
      else if (c === '(' || c === '[') d++;
      else if (c === ')' || c === ']') d--;
      else if (c === '{' && d === 0 && /,\s*$/.test(arg.slice(0, j))) { cut = j; break; }
    }
    if (cut >= 0) arg = arg.slice(0, cut);
    for (const x of arg.matchAll(new RegExp(str, 'g'))) keys.add(x[1]);
  }
  // The welcome steps.
  for (const m of s.matchAll(/(?:title|text|hint): '((?:[^'\\]|\\.)*)'/g)) if (f.endsWith('welcome.tsx')) keys.add(m[1]);
}
const add = (...xs: string[]) => xs.forEach((x) => x && keys.add(x));
add(...AISLES, ...CUISINES, ...EQUIPMENT, ...AVOID.map((a) => a[1]), ...PROTEINS.map((p) => p[0]), 'Veggie-packed');
// Lists of labels in logic.ts and premium.tsx (read as text: they pull in React Native).
const block = (file: string, name: string) => {
  const s = readFileSync(file, 'utf8');
  const at = s.indexOf(`export const ${name}`);
  const end = s.indexOf('\n];', at) > 0 && s.indexOf('\n];', at) < s.indexOf('\n\n', at + 10) + 2000 ? s.indexOf('\n];', at) : s.indexOf(';\n', at);
  return [...s.slice(at, end).matchAll(new RegExp(str, 'g'))].map((m) => m[1]).filter((x) => /^[A-Z+]/.test(x) && !/^[A-Z_]+$/.test(x));
};
for (const n of ['DIET_CHOICES', 'NUTRITION_SLIDERS', 'FILTER_GROUPS', 'FILTER_TIMES', 'HAVE_GROUPS']) add(...block('src/lib/logic.ts', n));
for (const n of ['PRO_BENEFITS', 'PREMIUM_IDEAS']) add(...block('src/lib/premium.tsx', n));
// Labels on recipes, kinds of meal, nutrition words.
add('Vegan', 'Vegetarian', 'Pescatarian', 'Gluten-free', 'Dairy-free', 'High protein', 'Low carb', 'Low fat', 'Keto', 'Paleo', 'Under 500 kcal');
add('Breakfast', 'Lunch', 'Dinner', 'Snack', 'Dessert', 'Meal', 'No cooking');
add('kcal', 'protein', 'carbs', 'fat', 'fiber', 'sugar', 'g', ', ', 'to', 'done', 'next step');
// Names of the parts of a meal in StatsKit.tsx.
add('Protein', 'Veg and fruit', 'Grains and carbs', 'Cuisine', 'Kind of dish');
// Built from pieces in pro.tsx.
for (const u of ['day', 'week', 'month', 'year']) add(`{n} ${u}`, `{n} ${u}s`);
for (const p of ['year', 'month']) add(`{price} a ${p}`, `{price} a ${p}.`, `Free for {time}, then {price} a ${p}.`);
const out = [...keys].filter((k) => k.trim() && !/^[a-z_]+$/.test(k) || ['to', 'g', 'kcal', 'protein', 'carbs', 'fat', 'fiber', 'sugar', 'done'].includes(k)).sort();
writeFileSync('scripts/i18n/keys.json', JSON.stringify(out, null, 1) + '\n');
console.log(out.length, 'keys');
