// Pieces shared by the stats on Past meals, "Your cooking" and My meals.
import { StyleSheet, Text, View } from 'react-native';
import { t, tn } from '../i18n';
import { partWord, type Part, type Period } from '../lib/variety';
import { C, F } from './theme';

/** A few numbers side by side, each with a small label under it. */
export function Facts({ items }: { items: [string, string][] }) {
  return (
    <View style={s.facts}>
      {items.map(([value, label]) => (
        <View key={label} style={s.fact} accessible accessibilityLabel={`${label}: ${value}`}>
          <Text style={[s.value, items.length > 4 && { fontSize: 17 }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
          <Text style={s.label}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

/** The four numbers for a week or month. A dash where there's nothing to say yet. */
export const periodFacts = (p: Period): [string, string][] => [
  [p.variety ? `${p.variety.score}/10` : '–', t('Variety')],
  [String(p.meals.length), t('Meals cooked')],
  [p.kcal === null ? '–' : String(p.kcal), t('kcal per serving')],
  [p.prot === null ? '–' : `${p.prot}${t('g')}`, t('protein per serving')],
];

const NAME: Record<Part, string> = { protein: 'Protein', veg: 'Veg and fruit', carb: 'Grains and carbs', cuisine: 'Cuisine', dish: 'Kind of dish' };

/** What's in a group of meals, in words. */
export function Mix({ parts }: { parts: { part: Part; kinds: [string, number][] }[] }) {
  return parts.filter((x) => x.kinds.length).map((x) => (
    <View key={x.part} style={s.mix}>
      <Text style={s.mixName}>{t(NAME[x.part])}</Text>
      <Text style={s.mixText}>{summary(x.part, x.kinds)}</Text>
    </View>
  ));
}

/** "Mostly chicken", or the few that came up most. */
function summary(part: Part, kinds: [string, number][]): string {
  if (part === 'veg') return tn(kinds.length, '{n} kind', '{n} kinds');
  const total = kinds.reduce((a, [, n]) => a + n, 0);
  const clear = kinds.length > 1 && kinds[0][1] > kinds[1][1] && kinds[0][1] / total >= 0.45;
  const s = clear ? t('Mostly {name}', { name: partWord(part, kinds[0][0]) }) : kinds.slice(0, 3).map(([k]) => partWord(part, k)).join(t(', '));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const s = StyleSheet.create({
  facts: { flexDirection: 'row', gap: 6 },
  fact: { flex: 1, alignItems: 'center', gap: 2 },
  value: { fontFamily: F.display, fontSize: 20, color: C.ink },
  label: { fontFamily: F.body, fontSize: 12, lineHeight: 15, color: C.muted, textAlign: 'center' },
  mix: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  mixName: { fontFamily: F.body, fontSize: 14, color: C.muted, width: 124 },
  mixText: { flex: 1, fontFamily: F.medium, fontSize: 14, lineHeight: 19, color: C.ink },
});
