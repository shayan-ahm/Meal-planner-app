// The Meal prep button on My meals, and small helpers.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { recipe } from '../lib/logic';
import type { AppState, PrepRun } from '../lib/types';
import { RUN_HOURS, useStore } from '../lib/store';
import { track } from '../lib/analytics';
import { lang, locale, t } from '../i18n';
import { tap } from './kit';
import { C, F } from './theme';

/** A cooking session that was started and left, for exactly the meals and servings that are on My meals now. */
export const openRun = (S: AppState): PrepRun | undefined => {
  const run = S.prepRun;
  return run && Date.now() - run.at < RUN_HOURS * 36e5 && run.meals.every((m) => S.plan.some((e) => e.r === m.r && e.s === m.s && !e.cooked)) ? run : undefined;
};

/**
 * The only thing Meal prep adds to My meals: one soft button that cooks these meals in one go, once there are 2 meals to cook.
 * Quieter than Cook and the grocery list on purpose. English only for now: the plan's texts aren't translated yet.
 */
export function PrepLink() {
  const { state } = useStore();
  const left = state.plan.filter((e) => recipe(e.r) && !e.cooked).length;
  const run = openRun(state);
  if (lang() !== 'en' || (left < 2 && !run)) return null;
  const sub = run ? t('You stopped at step {n}. Tap to continue.', { n: run.i + 1 })
    : t('Cook these in one go, store for later');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('Meal prep')}. ${sub}`}
      onPress={() => { tap(); track('prep_opened', { meals: left }); router.push('/prep'); }}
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

const s = StyleSheet.create({
  link: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.leafSoft, borderWidth: 1.5, borderColor: C.leaf, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14 },
  linkTitle: { fontFamily: F.semibold, fontSize: 16, color: C.leaf },
  sub: { fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.muted },
});
