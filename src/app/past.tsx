import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { track } from '../lib/analytics';
import { recipe, rName } from '../lib/logic';
import { FREE_PAST, mealRoom, usePro } from '../lib/premium';
import { actions, inPlan, useStore } from '../lib/store';
import { periods } from '../lib/variety';
import { Button, Heart, Muted, Photo, tap } from '../ui/kit';
import { Facts, periodFacts } from '../ui/StatsKit';
import { C, F, RTL, shadow } from '../ui/theme';
import { locale, t, tn } from '../i18n';

/** Earlier sets of meals, newest first. Tap a meal to open it, or + to add it to My meals. */
export default function PastMeals() {
  const { state, update } = useStore();
  const { pro, need } = usePro();
  const all = state.past || [];
  // Free plan: the most recent sets. Pro: all of them (up to 30).
  const past = pro ? all : all.slice(0, FREE_PAST);

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <Summary />
      {!past.length && <Muted>{t('Nothing here yet. When you start a new set on My meals, your old meals show up here.')}</Muted>}
      {past.map((set) => {
        const meals = set.meals.filter((e) => recipe(e.r));
        const cooked = meals.filter((e) => e.cooked).length;
        return (
          <View key={set.at} style={{ gap: 8 }}>
            <Text style={s.date}>
              {new Date(set.at).toLocaleDateString(locale(), { weekday: 'short', month: 'short', day: 'numeric' })}
              <Text style={s.count}>{'  ·  ' + t('{n} of {total} cooked', { n: cooked, total: meals.length })}</Text>
            </Text>
            <View style={s.card}>
              {meals.map((e, k) => {
                const r = recipe(e.r)!;
                const added = inPlan(state, r.id);
                return (
                  <View key={r.id} style={[s.row, k > 0 && s.line]}>
                    <Pressable style={s.open} onPress={() => router.push(`/recipe/${r.id}`)} accessibilityLabel={t('Open {name}', { name: rName(r) })}>
                      <Photo r={r} style={s.thumb} />
                      <View style={{ flex: 1 }}>
                        <Text style={s.name} numberOfLines={2}>{rName(r)}</Text>
                        <Muted>{e.cooked ? '✓ ' + t('Cooked') : t('Not cooked')}</Muted>
                      </View>
                    </Pressable>
                    <Heart id={r.id} from="past_meals" size={22} />
                    <Pressable
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={t(added ? '{name} is in My meals' : 'Add {name} to my meals', { name: rName(r) })}
                      disabled={added}
                      onPress={() => { tap(); if (!mealRoom(state, pro) && !need('meals')) return; track('meal_added', { recipe: r.id, from: 'past_meals' }); update(actions.addMeal(r.id, e.s || state.hh)); }}
                      style={[s.add, added && s.added]}
                    >
                      <Ionicons name={added ? 'checkmark' : 'add'} size={20} color={added ? C.leaf : C.leafInk} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </View>
        );
      })}
      {all.length > past.length && (
        <View style={s.more}>
          <Muted style={{ textAlign: 'center' }}>{tn(all.length - past.length, '{n} older set of meals', '{n} older sets of meals')}</Muted>
          <Button title={t('See them all with Pro')} kind="ghost" onPress={() => need('past')} />
        </View>
      )}
    </ScrollView>
  );
}

/** This month's cooking at the top; tap it for weeks, months and more. */
function Summary() {
  const { state } = useStore();
  const [now] = useState(() => Date.now());
  if (!state.log?.length) return null;
  const [m] = periods(state.log, state.prefs, 'month', 1, now);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('Your cooking')} onPress={() => { tap(); router.push('/stats'); }} style={({ pressed }) => [s.summary, pressed && { opacity: 0.7 }]}>
      <View style={s.summaryHead}>
        <Ionicons name="stats-chart" size={16} color={C.leaf} />
        <Text style={s.summaryTitle}>{t('Your cooking')}</Text>
        <Muted>{t('This month')}</Muted>
        <Ionicons name={RTL ? 'chevron-back' : 'chevron-forward'} size={18} color={C.leaf} />
      </View>
      <Facts items={periodFacts(m)} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  summary: { gap: 12, backgroundColor: C.leafSoft, borderRadius: 14, padding: 14 },
  summaryHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  summaryTitle: { flex: 1, fontFamily: F.display, fontSize: 17, color: C.ink },
  date: { fontFamily: F.semibold, fontSize: 15, color: C.ink },
  count: { fontFamily: F.body, fontSize: 13, color: C.muted },
  card: { backgroundColor: C.surface, borderRadius: 14, paddingHorizontal: 12, ...shadow },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  line: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumb: { width: 52, height: 52, borderRadius: 10 },
  name: { fontFamily: F.display, fontSize: 15, lineHeight: 19, color: C.ink },
  add: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.leaf, alignItems: 'center', justifyContent: 'center' },
  added: { backgroundColor: C.leafSoft },
  more: { gap: 8, padding: 14, backgroundColor: C.surface, borderRadius: 14 },
});
