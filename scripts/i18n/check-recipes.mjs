// Checks translated recipe text against scripts/i18n/source: same recipes, same number of steps,
// and each step keeps the same amount placeholders ({0}, {1}, ...). Run: node scripts/i18n/check-recipes.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const srcDir = path.join(root, 'scripts/i18n/source');
const src = {};
for (const f of fs.readdirSync(srcDir).filter((f) => /^recipes-\d+\.json$/.test(f))) {
  Object.assign(src, JSON.parse(fs.readFileSync(path.join(srcDir, f), 'utf8')));
}
const ph = (s) => (s.match(/\{\d+\}/g) || []).sort().join(',');
// Pieces that grow with the servings, "[4]" or "[1 lime|limes]": the same numbers in every language.
const pc = (s) => (s.match(/\[[\d.]+(?=[\] ])/g) || []).sort().join(',');
let bad = 0;
for (const lang of ['fr', 'es', 'pt', 'de', 'fa', 'ar']) {
  const dir = path.join(root, 'src/i18n/recipes', lang);
  const got = {};
  for (const f of fs.readdirSync(dir).filter((f) => /^recipes-\d+[a-z]?\.json$/.test(f))) {
    Object.assign(got, JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).r);
  }
  const issues = [];
  for (const [id, e] of Object.entries(src)) {
    const r = got[id];
    if (!r) { issues.push(`${id}: missing`); continue; }
    for (const k of ['n', 'a', 'p']) if (e[k] && !r[k]) issues.push(`${id}: no ${k}`);
    if (r.s?.length !== e.s.length) issues.push(`${id}: ${r.s?.length} steps, want ${e.s.length}`);
    else e.s.forEach((s, i) => { if (ph(s) !== ph(r.s[i])) issues.push(`${id} step ${i + 1}: placeholders ${ph(r.s[i])} want ${ph(s)}`); if (pc(s) !== pc(r.s[i])) issues.push(`${id} step ${i + 1}: pieces ${pc(r.s[i])} want ${pc(s)}`); });
    if (e.t && r.t?.length !== e.t.length) issues.push(`${id}: ${r.t?.length} titles, want ${e.t.length}`);
  }
  for (const id of Object.keys(got)) if (!src[id]) issues.push(`${id}: not a recipe`);
  const done = Object.keys(src).filter((id) => got[id]).length;
  console.log(`${lang}: ${done}/${Object.keys(src).length} recipes, ${issues.filter((s) => !s.endsWith('missing')).length} problems`);
  issues.filter((s) => !s.endsWith('missing')).slice(0, 20).forEach((s) => console.log('  ' + s));
  bad += issues.filter((s) => !s.endsWith('missing')).length;
}
process.exit(bad ? 1 : 0);
