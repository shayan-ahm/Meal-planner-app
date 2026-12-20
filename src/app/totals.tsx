// "Your day": opened from the totals line on My meals. An average day (or week) from the meals
// in My meals, for one person, against the Daily targets set in Advanced.
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { dayTotals, portionOf, recipe, scaledMacro, type Aim } from '../lib/logic';
import { useStore } from '../lib/store';
import { Button, Muted } from '../ui/kit';
import { Segments } from '../ui/SettingsKit';
import { C, F, shadow } from '../ui/theme';

const ROWS: [keyof Aim, string, string][] = [['kcal', 'Calories', ' kcal'], ['prot', 'Protein', 'g'], ['carb', 'Carbs', 'g'], ['fat', 'Fat', 'g']];

export default function Totals() {
  const { state } = useStore();
  const [span, setSpan] = useState<1 | 7>(1);
  const d = dayTotals(state);
  if (!d) {
    return (
      <View style={s.wrap}>
        <Muted>Turn on Daily targets in Advanced and add a few meals to see your day.</Muted>
        <Button title="Open Advanced" onPress={() => router.replace('/advanced')} />
      </View>
    );
  }
  const n = (x: number) => Math.round(x * span).toLocaleString();
  const rest = Math.max(0, Math.round(((state.targets!.kcal - d.goal.kcal) * span) / 50) * 50);
  const meals = state.plan.map((e) => recipe(e.r)).filter(Boolean);

  return (
    <ScrollView style={{ backgroundColor: C.surface }} contentContainerStyle={s.wrap}>
      <Segments value={span} onChange={setSpan} options={[[1, 'Per day'], [7, 'Per week']]} />
      <View style={s.card}>
        <Text style={[s.status, !d.ok && { color: C.ink }]}>{d.ok ? '✓ On target' : d.status}</Text>
        {ROWS.filter(([k]) => k === 'kcal' || k === 'prot' || d.goal[k]).map(([k, label, unit]) => {
          const have = d.day[k], goal = d.goal[k];
          const pct = goal ? Math.min(1, have / goal) : 0;
          const over = !!goal && have > goal * 1.1 && k !== 'prot';
          return (
            <View key={k} style={{ gap: 6 }}>
              <View style={s.rowHead}>
                <Text style={s.label}>{label}</Text>
                <Text style={s.val}><Text style={s.bold}>{n(have)}</Text> / {n(goal)}{unit}</Text>
              </View>
              <View style={s.track}><View style={[s.fill, { width: `${pct * 100}%` }, over && { backgroundColor: C.star }]} /></View>
            </View>
          );
        })}
      </View>
      <Muted>
        For one person, from the average of your {meals.length} {meals.length === 1 ? 'meal' : 'meals'}, at {d.meals} Mealset {d.meals === 1 ? 'meal' : 'meals'} a day.
        {d.meals < 3 ? ` Breakfast and snacks make up the rest: about ${rest.toLocaleString()} kcal a ${span === 1 ? 'day' : 'week'}.` : ''}
      </Muted>
      <View style={s.card}>
        {meals.map((r) => {
          const m = scaledMacro(state, r!);
          const f = portionOf(state, r!);
          return (
            <View key={r!.id} style={s.meal}>
              <Text style={s.mealName} numberOfLines={1}>{r!.n}{f !== 1 ? <Text style={s.portion}>  ×{f}</Text> : null}</Text>
              <Text style={s.mealVal}>{m ? `${m.kcal} kcal · ${m.prot}g` : '—'}</Text>
            </View>
          );
        })}
      </View>
      <Button title="Change targets" kind="ghost" onPress={() => router.replace('/advanced')} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 16, gap: 14, backgroundColor: C.surface, flexGrow: 1 },
  card: { backgroundColor: C.bg, borderRadius: 18, padding: 16, gap: 14, ...shadow },
  status: { fontFamily: F.display, fontSize: 20, color: C.leaf },
  rowHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  label: { fontFamily: F.semibold, fontSize: 15, color: C.ink },
  val: { fontFamily: F.body, fontSize: 14, color: C.muted },
  bold: { fontFamily: F.semibold, color: C.ink },
  track: { height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: C.leaf },
  meal: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mealName: { flex: 1, fontFamily: F.medium, fontSize: 14, color: C.ink },
  portion: { fontFamily: F.semibold, fontSize: 12, color: C.leaf },
  mealVal: { fontFamily: F.body, fontSize: 13, color: C.muted },
});
