// The app shows Western digits everywhere (amounts are filled in at run time), so translated
// text uses them too. Run: node scripts/i18n/digits.mjs  to convert any Persian/Arabic digits.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const fix = (s) => s.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
for (const lang of ['fa', 'ar']) {
  const files = [path.join(root, `src/i18n/ui/${lang}.json`)];
  const dir = path.join(root, 'src/i18n/recipes', lang);
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.json')) files.push(path.join(dir, f));
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    if (fix(s) !== s) { fs.writeFileSync(f, fix(s)); console.log('fixed', path.relative(root, f)); }
  }
}
