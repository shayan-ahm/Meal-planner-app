// Languages. Every piece of text in the app is written in English and passed through t(),
// which looks it up in the person's language (src/i18n/ui/<lang>.json) and falls back to English.
// The language follows the phone unless it's picked in Settings.
import { Platform, Settings } from 'react-native';
import ar from './ui/ar.json';
import de from './ui/de.json';
import es from './ui/es.json';
import fa from './ui/fa.json';
import fr from './ui/fr.json';
import pt from './ui/pt.json';

export type Lang = 'en' | 'fr' | 'es' | 'pt' | 'de' | 'fa' | 'ar';

/** Each language in its own name, in the order shown in Settings. */
export const LANGS: [Lang, string][] = [
  ['en', 'English'], ['fr', 'Français'], ['es', 'Español'], ['pt', 'Português'], ['de', 'Deutsch'], ['fa', 'فارسی'], ['ar', 'العربية'],
];

/** ui: app text, English -> translation. units: "tbsp", "cups", ... -> translation. */
type Dict = { ui: Record<string, string>; units: Record<string, string> };
const DICTS: Partial<Record<Lang, Dict>> = { fr, es, pt, de, fa, ar };

let cur: Lang = 'en';
export const lang = () => cur;
export const setLang = (l: Lang) => { cur = l; };
export const isLang = (x: unknown): x is Lang => LANGS.some(([k]) => k === x);
/** Farsi and Arabic read right to left. */
export const isRtl = (l: Lang = cur) => l === 'fa' || l === 'ar';

let device: Lang | null = null;
/** The phone's language, if Mealset has it; otherwise English. */
export function deviceLang(): Lang {
  if (!device) device = findDeviceLang();
  return device;
}
function findDeviceLang(): Lang {
  const tries: string[] = [];
  try {
    if (Platform.OS === 'ios') tries.push(...((Settings.get('AppleLanguages') as string[] | undefined) || []));
  } catch {}
  try {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined') tries.push(...(navigator.languages || [navigator.language]));
  } catch {}
  try { tries.push(Intl.DateTimeFormat().resolvedOptions().locale); } catch {}
  for (const x of tries) {
    const k = String(x || '').slice(0, 2).toLowerCase();
    if (isLang(k)) return k;
  }
  return 'en';
}

type Vars = Record<string, string | number>;
const fill = (s: string, v?: Vars) => (v ? s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m)) : s);

/** The text in the person's language. {name} in the text is filled from vars. */
export function t(s: string, v?: Vars): string {
  return fill((cur !== 'en' && DICTS[cur]?.ui[s]) || s, v);
}

/** One or many: tn(3, '{n} meal', '{n} meals'). */
export const tn = (n: number, one: string, many: string, v?: Vars) => t(n === 1 ? one : many, { n, ...v });

/** A unit word ("tbsp", "cups", "can") in the person's language. */
export const unit = (u: string) => (cur !== 'en' && DICTS[cur]?.units[u]) || u;

/** For dates: the person's language (Farsi gets the Persian calendar, as people there expect). */
export const locale = () => (cur === 'en' ? undefined : cur);

/** Lower case, except in German where nouns keep their capital. */
export const lower = (s: string) => (cur === 'de' ? s : s.toLowerCase());
