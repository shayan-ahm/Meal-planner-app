// "Your cooking": opened from the small summary on Past meals. Weeks or months of cooked meals:
// how varied they were, and calories and protein per serving. Counts meals, not what was eaten.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { lang, locale, t, tn } from '../i18n';
import { track } from '../lib/analytics';
import { rName } from '../lib/logic';
import { mealRoom, usePro } from '../lib/premium';
import { actions, inPlan, useStore } from '../lib/store';
import { MIN_MEALS, partWord, periods, somethingDifferent, type Part, type PartScore, type Period, type Span } from '../lib/variety';
import { Muted, Photo, tap } from '../ui/kit';
import { Segments } from '../ui/SettingsKit';
import { C, F, shadow } from '../ui/theme';

const SHOWN: Record<Span, number> = { week: 8, month: 6 };

export default function Stats() {
  const { state, update } = useStore();
  const { pro, need } = usePro();
  const [span, setSpan] = useState<Span>('month');
  // Counted back from now (0 = this week or month), so it means the same after switching.
  const [back, setBack] = useState(0);
  const [now] = useState(() => Date.now());
  // Picked once, so the list stays put while meals are added from it.
  const [ideas] = useState(() => ((state.log?.length || 0) >= MIN_MEALS ? somethingDifferent(state, 3) : []));
  useEffect(() => { track('stats_viewed', { meals_logged: state.log?.length || 0 }); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const list = periods(state.log || [], state.prefs, span, SHOWN[span], now);
  const at = list.length - 1 - back;
  const cur = list[at];
  const n = cur.meals.length;

  return (
    <ScrollView style={{ backgroundColor: C.surface }} contentContainerStyle={s.wrap}>
      <Segments value={span} onChange={(v) => { setSpan(v); setBack(0); }} options={[['week', t('Week')], ['month', t('Month')]]} />

      <View style={s.card}>
        <Text style={s.title} accessibilityRole="header">{periodName(cur, span, back)}</Text>
        <View style={s.facts}>
          <Fact value={cur.variety ? `${cur.variety.score}/10` : '–'} label={t('Variety')} />
          <Fact value={String(n)} label={t('Meals cooked')} />
          <Fact value={cur.kcal === null ? '–' : String(cur.kcal)} label={t('kcal per serving')} />
          <Fact value={cur.prot === null ? '–' : `${cur.prot}${t('g')}`} label={t('protein per serving')} />
        </View>
        {list.some((p) => p.variety) && (
          <View style={{ gap: 2 }}>
            <Muted>{t('Variety')}</Muted>
            <View style={s.chart}>
              {list.map((p, i) => {
                const on = i === at, v = p.variety?.score || 0;
                return (
                  <Pressable
                    key={p.from}
                    style={s.col}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={`${periodName(p, span, list.length - 1 - i)}: ${v ? `${t('Variety')} ${v}/10` : tn(p.meals.length, '{n} meal', '{n} meals')}`}
                    onPress={() => { tap(); setBack(list.length - 1 - i); }}
                  >
                    <View style={s.plot}>
                      {on && v > 0 && <Text style={s.barValue}>{v}</Text>}
                      <View style={[v ? { height: v * 6 } : s.none, s.bar, on && { backgroundColor: v ? C.leaf : C.muted }]} />
                    </View>
                    {/* Dates side by side don't fit, so every other week, and none next to the picked one. */}
                    <Text style={[s.tick, on && s.tickOn]} numberOfLines={1}>{span === 'month' || on || ((list.length - 1 - i) % 2 === 0 && Math.abs(i - at) > 1) ? tickName(p, span) : ' '}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
        {!cur.variety && back === 0 && <Muted style={s.center}>{tn(Math.max(1, MIN_MEALS - n), 'Cook {n} more meal to see your variety.', 'Cook {n} more meals to see your variety.')}</Muted>}
      </View>

      {!!cur.variety && (
        <View style={s.card}>
          <Text style={s.title} accessibilityRole="header">{t('What you cooked')}</Text>
          {cur.variety.parts.filter((x) => x.kinds.length).map((x) => (
            <View key={x.part} style={s.mix}>
              <Text style={s.mixName}>{t(PART_NAME[x.part])}</Text>
              <Text style={s.mixText}>{summary(x)}</Text>
            </View>
          ))}
        </View>
      )}

      {ideas.length > 0 && (
        <View style={s.card}>
          <Text style={s.title} accessibilityRole="header">{t('Something different?')}</Text>
          {ideas.map(({ r, fresh }) => {
            const added = inPlan(state, r.id);
            return (
              <View key={r.id} style={s.idea}>
                <Pressable style={s.open} onPress={() => router.push(`/recipe/${r.id}`)} accessibilityLabel={t('Open {name}', { name: rName(r) })}>
                  <Photo r={r} style={s.thumb} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.name} numberOfLines={2}>{rName(r)}</Text>
                    <Muted numberOfLines={1}>{t('New: {list}', { list: fresh.slice(0, 2).join(t(', ')) })}</Muted>
                  </View>
                </Pressable>
                <Pressable
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t(added ? '{name} is in My meals' : 'Add {name} to my meals', { name: rName(r) })}
                  disabled={added}
                  onPress={() => { tap(); if (!mealRoom(state, pro) && !need('meals')) return; track('meal_added', { recipe: r.id, from: 'something_different' }); update(actions.addMeal(r.id, state.hh)); }}
                  style={s.add}
                >
                  <Ionicons name={added ? 'checkmark' : 'add'} size={20} color={C.leaf} />
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
      <Muted style={s.center}>{t('Only counts meals you finished in cook mode.')}</Muted>
    </ScrollView>
  );
}

function Fact({ value, label }: { value: string; label: string }) {
  return (
    <View style={s.fact} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={s.factValue}>{value}</Text>
      <Text style={s.factLabel}>{label}</Text>
    </View>
  );
}

const PART_NAME: Record<Part, string> = { protein: 'Protein', veg: 'Veg and fruit', carb: 'Grains and carbs', cuisine: 'Cuisine', dish: 'Kind of dish' };

/** "Mostly chicken", or the few that came up most. */
function summary({ part, kinds }: PartScore): string {
  if (part === 'veg') return tn(kinds.length, '{n} kind', '{n} kinds');
  const total = kinds.reduce((a, [, n]) => a + n, 0);
  const s = kinds.length > 1 && kinds[0][1] / total >= 0.45
    ? t('Mostly {name}', { name: partWord(part, kinds[0][0]) })
    : kinds.slice(0, 3).map(([k]) => partWord(part, k)).join(t(', '));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Months here are January to December, also in Farsi, where dates otherwise use the Persian calendar. */
const monthLocale = () => (lang() === 'fa' ? 'fa-u-ca-gregory' : locale());

function periodName(p: Period, span: Span, back: number): string {
  if (back === 0) return t(span === 'week' ? 'This week' : 'This month');
  const d = new Date(p.from);
  if (span === 'week') return t('Week of {date}', { date: d.toLocaleDateString(locale(), { month: 'short', day: 'numeric' }) });
  const name = d.toLocaleDateString(monthLocale(), { month: 'long' });
  return name.charAt(0).toUpperCase() + name.slice(1);
}
const tickName = (p: Period, span: Span) => new Date(p.from).toLocaleDateString(span === 'month' ? monthLocale() : locale(), span === 'month' ? { month: 'short' } : { month: 'short', day: 'numeric' });

const s = StyleSheet.create({
  wrap: { padding: 16, gap: 14, paddingBottom: 40 },
  card: { backgroundColor: C.bg, borderRadius: 14, padding: 16, gap: 12, ...shadow },
  title: { fontFamily: F.display, fontSize: 17, color: C.ink },
  facts: { flexDirection: 'row', gap: 6 },
  fact: { flex: 1, alignItems: 'center', gap: 2 },
  factValue: { fontFamily: F.display, fontSize: 20, color: C.ink },
  factLabel: { fontFamily: F.body, fontSize: 12, lineHeight: 15, color: C.muted, textAlign: 'center' },
  chart: { flexDirection: 'row' },
  col: { flex: 1, alignItems: 'center', gap: 6 },
  plot: { height: 82, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'flex-end', borderBottomWidth: 1, borderBottomColor: C.line },
  bar: { width: 20, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: '#A9D8BB' },
  none: { height: 3, opacity: 0.5 },
  barValue: { fontFamily: F.semibold, fontSize: 12, color: C.ink, marginBottom: 3 },
  // Wider than its column, so "Nov 29" stays on one line between unlabelled neighbours.
  tick: { fontFamily: F.body, fontSize: 11, color: C.muted, marginHorizontal: -12 },
  tickOn: { fontFamily: F.semibold, color: C.ink },
  center: { textAlign: 'center' },
  mix: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  mixName: { fontFamily: F.body, fontSize: 14, color: C.muted, width: 124 },
  mixText: { flex: 1, fontFamily: F.medium, fontSize: 14, lineHeight: 19, color: C.ink },
  idea: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumb: { width: 52, height: 52, borderRadius: 10 },
  name: { fontFamily: F.display, fontSize: 15, lineHeight: 19, color: C.ink },
  add: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.leafSoft, alignItems: 'center', justifyContent: 'center' },
});
