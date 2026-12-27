// Checks the translations: every app text has one, and every {placeholder} is kept.
// Run: npx tsx scripts/i18n/check.ts  (after scripts/i18n/keys.ts)
import { readFileSync } from 'node:fs';

const keys: string[] = JSON.parse(readFileSync('scripts/i18n/keys.json', 'utf8'));
const UNITS = ['tbsp', 'tsp', 'cup', 'cups', 'lb', 'oz', 'fl oz', 'g', 'kg', 'ml', 'in', 'bunch', 'bunches', 'pinch', 'pinches', 'clove', 'cloves', 'can', 'cans', 'slice', 'slices', 'head', 'heads', 'piece', 'jar', 'jars', 'pack', 'packs', 'loaf', 'loaves', 'sheet', 'sheets'];
const holes = (s: string) => new Set(s.match(/\{\w+\}/g) || []);
// A translation may leave out {n} (Arabic says "one meal" in words), but no other value, and adds none.
const okHoles = (k: string, v: string) => { const a = holes(k), b = holes(v); return [...b].every((x) => a.has(x)) && [...a].every((x) => x === '{n}' || b.has(x)); };
let bad = 0;
for (const l of ['fr', 'es', 'pt', 'de', 'fa', 'ar']) {
  const d = JSON.parse(readFileSync(`src/i18n/ui/${l}.json`, 'utf8'));
  const miss = keys.filter((k) => !(k in d.ui));
  const extra = Object.keys(d.ui).filter((k) => !keys.includes(k));
  const wrong = Object.entries(d.ui as Record<string, string>).filter(([k, v]) => !okHoles(k, v));
  const um = UNITS.filter((u) => !(u in d.units));
  if (miss.length || wrong.length || um.length) bad++;
  console.log(l, `missing ${miss.length}`, miss.slice(0, 8), `unused ${extra.length}`, extra.slice(0, 5), `placeholders ${wrong.length}`, wrong.slice(0, 5), `units missing ${um.length}`, um);
}
process.exit(bad ? 1 : 0);
