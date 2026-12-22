// Meal prep pieces used on more than one screen.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { prepFact } from '../data/prep';
import { router } from 'expo-router';
import { recipe, rName } from '../lib/logic';
import type { AppState, PrepRun } from '../lib/types';
import { actions, RUN_HOURS, useStore } from '../lib/store';
import { track } from '../lib/analytics';
import { lang, locale, t, tn } from '../i18n';
import { Button, Photo, tap } from './kit';
import { C, F, shadow } from './theme';

/** "Keeps 4 days · freezes well" */
export const keepsText = (id: string) => {
  const f = prepFact(id);
  if (!f) return '';
  return tn(f.days, 'Keeps {n} day', 'Keeps {n} days') + (f.freeze ? ' · ' + t('freezes well') : '');
};

/** A cooking session that was started and left, for exactly the meals and servings that are on My meals now. */
export const openRun = (S: AppState): PrepRun | undefined => {
  const run = S.prepRun;
  return run && Date.now() - run.at < RUN_HOURS * 36e5 && run.meals.every((m) => S.plan.some((e) => e.r === m.r && e.s === m.s && !e.cooked)) ? run : undefined;
};

/**
 * The only thing Meal prep adds to My meals: one soft button to its own screen, once there are 2 meals to cook.
 * Quieter than Cook and the grocery list on purpose. English only for now: the plan's texts aren't translated yet.
 */
export function PrepLink() {
  const { state } = useStore();
  const left = state.plan.filter((e) => recipe(e.r) && !e.cooked).length;
  const run = openRun(state);
  if (lang() !== 'en' || (left < 2 && !run && !state.boxes)) return null;
  const sub = run ? t('You stopped at step {n}. Tap to continue.', { n: run.i + 1 })
    : left < 2 ? t('See the boxes you made')
    : t('Cook these in one go, store for later');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('Meal prep')}. ${sub}`}
      onPress={() => { tap(); track('prep_opened', { meals: left }); router.push('/meal-prep'); }}
      style={({ pressed }) => [s.link, pressed && { opacity: 0.7 }]}
    >
      <Ionicons name="layers-outline" size={22} color={C.leaf} />
      <View style={{ flex: 1 }}>
        <Text style={s.linkTitle}>{t('Meal prep')}</Text>
        <Text style={s.sub}>{sub}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={C.leaf} />
    </Pressable>
  );
}

const DAY = 864e5;
/** "Thursday": the last day to eat something cooked `at`, after `days` in the fridge. */
export const eatBy = (at: number, days: number) => new Date(at + days * DAY).toLocaleDateString(locale(), { weekday: 'long' });

/** After a session: what's in the fridge and until when. */
export function BoxesCard() {
  const { state, update } = useStore();
  const b = state.boxes;
  if (!b) return null;
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const rows = b.meals.map((m) => ({ ...m, f: prepFact(m.r), rec: recipe(m.r) })).filter((m) => m.rec && m.f);
  if (!rows.length) return null;
  return (
    <View style={s.card}>
      <Text style={s.title}>{t('Your boxes')}</Text>
      {rows.map((m) => {
        const over = now > new Date(b.at + m.f!.days * DAY).setHours(23, 59, 59);
        return (
          <View key={m.r} style={s.row}>
            <Photo r={m.rec!} style={s.th} />
            <View style={{ flex: 1 }}>
              <Text style={s.name} numberOfLines={1}>{rName(m.rec!)}</Text>
              {m.fridge > 0 && <Text style={[s.sub, over && { color: C.warn }]}>{over ? t('Past its fridge days. Throw away what’s left.') : tn(m.fridge, '{n} box in the fridge · eat by {day}', '{n} boxes in the fridge · eat by {day}', { day: eatBy(b.at, m.f!.days) })}</Text>}
              {m.freezer > 0 && <Text style={s.sub}>{tn(m.freezer, '{n} box in the freezer', '{n} boxes in the freezer')}</Text>}
            </View>
          </View>
        );
      })}
      <Button title={t('All eaten')} kind="link" onPress={() => update(actions.clearBoxes())} />
    </View>
  );
}

const s = StyleSheet.create({
  link: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.leafSoft, borderWidth: 1.5, borderColor: C.leaf, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14 },
  linkTitle: { fontFamily: F.semibold, fontSize: 16, color: C.leaf },
  card: { backgroundColor: C.surface, borderRadius: 14, padding: 14, paddingBottom: 4, gap: 10, ...shadow },
  title: { fontFamily: F.display, fontSize: 17, color: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  th: { width: 48, height: 48, borderRadius: 10 },
  name: { fontFamily: F.display, fontSize: 15, color: C.ink },
  sub: { fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.muted },
});
