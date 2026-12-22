import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { track } from '../lib/analytics';
import { FILTER_GROUPS, rName, timeText } from '../lib/logic';
import { byWeek, plannedMeals, summarize, type StatRange } from '../lib/stats';
import { useStore } from '../lib/store';
import { Chip, H3, Muted, tap } from '../ui/kit';
import { C, F } from '../ui/theme';
import { locale, t, tn } from '../i18n';

const RANGES: [StatRange, string][] = [['now', 'My meals'], ['week', 'Week'], ['month', 'Month']];
/** Main ingredients use the same names as the Recipes filter. */
const MAIN = new Map((FILTER_GROUPS.find((g) => g.k === 'prot')?.opts || []).map(([k, , label]) => [k, label]));
const num = (v: number) => v.toLocaleString(locale());
const kcal = (v: number) => num(Math.round(v / 10) * 10);
const grams = (v: number) => num(Math.round(v)) + t('g');

/** Averages for the meals planned now, in the last 7 days or in the last 4 weeks. Nothing to log. */
export default function StatsScreen() {
  const { state } = useStore();
  const [range, setRange] = useState<StatRange>('now');
  const [metric, setMetric] = useState<'kcal' | 'prot'>('kcal');
  const [now] = useState(() => Date.now());
  const meals = plannedMeals(state, range, now);
  const x = summarize(meals);
  const day = (d: number) => new Date(d).toLocaleDateString(locale(), { month: 'short', day: 'numeric' });

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={s.main}>
      <View style={s.seg}>
        {RANGES.map(([k, label]) => (
          <Pressable
            key={k}
            accessibilityRole="button"
            accessibilityState={{ selected: range === k }}
            onPress={() => { tap(); track('stats_range', { range: k }); setRange(k); }}
            style={[s.segBtn, range === k && s.segOn]}
          >
            <Text style={[s.segText, range === k && { color: C.leafInk }]}>{t(label)}</Text>
          </Pressable>
        ))}
      </View>

      {!x.count ? (
        <View style={s.empty}>
          <Text style={s.emptyTitle}>{t('No meals yet')}</Text>
          <Muted>{t('Add meals and their stats show up here. Nothing to log.')}</Muted>
        </View>
      ) : (
        <>
          <Muted>
            {range === 'now' ? tn(x.count, '{n} meal in My meals', '{n} meals in My meals', { n: num(x.count) })
              : range === 'week' ? tn(x.count, '{n} meal planned in the last 7 days', '{n} meals planned in the last 7 days', { n: num(x.count) })
              : tn(x.count, '{n} meal planned in the last 4 weeks', '{n} meals planned in the last 4 weeks', { n: num(x.count) })}
          </Muted>

          {x.known > 0 && (
            <View style={s.block}>
              <H3>{t('Average per serving')}</H3>
              <View style={s.nut}>
                {([['kcal', kcal(x.avg.kcal)], ['protein', grams(x.avg.prot)], ['carbs', grams(x.avg.carb)], ['fat', grams(x.avg.fat)], ['fiber', grams(x.avg.fib)], ['sugar', grams(x.avg.sug)]] as const).map(([l, v]) => (
                  <View key={l} style={s.nutCell}><Text style={s.nutVal}>{v}</Text><Muted>{t(l)}</Muted></View>
                ))}
              </View>
              {range === 'now' && x.known > 1 && (
                <Muted>{t('All {n} together, one serving of each: {kcal} kcal and {prot}g protein.', { n: num(x.known), kcal: kcal(x.avg.kcal * x.known), prot: num(Math.round(x.avg.prot * x.known)) })}</Muted>
              )}
            </View>
          )}

          {range === 'month' && x.known > 0 && (
            <View style={s.block}>
              <H3>{t('Week by week')}</H3>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Chip label={t('Calories')} on={metric === 'kcal'} onPress={() => setMetric('kcal')} />
                <Chip label={t('Protein')} on={metric === 'prot'} onPress={() => setMetric('prot')} />
              </View>
              <Bars wide rows={byWeek(meals, now).map((w) => ({
                key: String(w.from),
                label: `${day(w.from)} – ${day(w.to)}`,
                n: w.stats.avg[metric],
                text: !w.stats.known ? '–' : metric === 'kcal' ? kcal(w.stats.avg.kcal) : grams(w.stats.avg.prot),
              }))} />
            </View>
          )}

          <View style={s.block}>
            <H3>{t('Variety')}</H3>
            <Bars rows={x.mains.map(([k, n]) => ({ key: k || 'other', label: t(k ? MAIN.get(k) || k : 'Other'), n, text: num(n) }))} />
          </View>

          {range !== 'now' && x.repeats.length > 0 && (
            <View style={s.block}>
              <H3>{t('Planned most')}</H3>
              {x.repeats.slice(0, 3).map(([r, n]) => (
                <View key={r.id} style={s.most}>
                  <Text style={s.mostName}>{rName(r)}</Text>
                  <Text style={s.value}>{t('{n} times', { n: num(n) })}</Text>
                </View>
              ))}
            </View>
          )}

          <Text style={s.time}>{t('Average cooking time: {time}', { time: timeText(Math.round(x.minutes)) })}</Text>
          <Muted>{t('Estimates for the recipes as written. Changes you make while cooking aren’t counted.')}</Muted>
        </>
      )}
    </ScrollView>
  );
}

/** One row per item: name, bar, value. */
function Bars({ rows, wide }: { rows: { key: string; label: string; n: number; text: string }[]; wide?: boolean }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <View style={{ gap: 10 }}>
      {rows.map((r) => (
        <View key={r.key} style={s.bar} accessible accessibilityLabel={`${r.label}: ${r.text}`}>
          <Text style={[s.barLabel, wide && { width: 122 }]}>{r.label}</Text>
          <View style={{ flex: 1 }}><View style={[s.fill, { width: `${(r.n / max) * 100}%` }]} /></View>
          <Text style={[s.value, { minWidth: wide ? 44 : 22 }]}>{r.text}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  main: { padding: 16, gap: 18, paddingBottom: 40 },
  seg: { flexDirection: 'row', backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 3 },
  segBtn: { flex: 1, minHeight: 42, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: C.leaf },
  segText: { fontFamily: F.semibold, fontSize: 14, color: C.muted, textAlign: 'center' },
  empty: { gap: 6, padding: 16, backgroundColor: C.surface, borderRadius: 14 },
  emptyTitle: { fontFamily: F.display, fontSize: 17, color: C.ink },
  block: { gap: 10 },
  nut: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  nutCell: { flexBasis: '31%', flexGrow: 1, backgroundColor: C.surface, borderRadius: 12, padding: 10, alignItems: 'center' },
  nutVal: { fontFamily: F.display, fontSize: 21, color: C.ink },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barLabel: { width: 110, fontFamily: F.body, fontSize: 13, color: C.ink },
  fill: { height: 12, backgroundColor: C.leaf, borderStartStartRadius: 0, borderEndStartRadius: 0, borderStartEndRadius: 4, borderEndEndRadius: 4 },
  value: { fontFamily: F.semibold, fontSize: 13, color: C.ink, textAlign: 'right' },
  most: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  mostName: { flex: 1, fontFamily: F.body, fontSize: 14, lineHeight: 19, color: C.ink },
  time: { fontFamily: F.medium, fontSize: 14, color: C.ink },
});
