// "At a glance": opened from the line under the My meals title. What the current meals add up to.
// On purpose no score, no advice and no swaps here: choosing meals should stay easy.
import { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { t } from '../i18n';
import { track } from '../lib/analytics';
import { info, recipe } from '../lib/logic';
import { useStore } from '../lib/store';
import type { Recipe } from '../lib/types';
import { PARTS, tally } from '../lib/variety';
import { Muted } from '../ui/kit';
import { Facts, Mix } from '../ui/StatsKit';
import { C, F, shadow } from '../ui/theme';

export default function Glance() {
  const { state } = useStore();
  const meals = state.plan.map((e) => recipe(e.r)).filter(Boolean) as Recipe[];
  useEffect(() => { track('meals_glance_viewed', { meals: meals.length }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const macros = meals.flatMap((r) => info(r).macro || []);
  const avg = (k: 'kcal' | 'prot' | 'carb' | 'fat' | 'fib') => Math.round(macros.reduce((a, m) => a + m[k], 0) / macros.length);
  const g = (k: 'prot' | 'carb' | 'fat' | 'fib') => `${avg(k)}${t('g')}`;
  return (
    <ScrollView style={{ backgroundColor: C.surface }} contentContainerStyle={s.wrap}>
      {!meals.length && <Muted>{t('No meals yet')}</Muted>}
      {macros.length > 0 && (
        <View style={s.card}>
          <Text style={s.title} accessibilityRole="header">{t('Average per serving')}</Text>
          <Facts items={[[String(avg('kcal')), t('kcal')], [g('prot'), t('protein')], [g('carb'), t('carbs')], [g('fat'), t('fat')], [g('fib'), t('fiber')]]} />
        </View>
      )}
      {meals.length > 0 && (
        <View style={s.card}>
          <Text style={s.title} accessibilityRole="header">{t('What’s in your meals')}</Text>
          <Mix parts={PARTS.map((part) => ({ part, kinds: tally(meals, part) }))} />
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 16, gap: 14, paddingBottom: 40 },
  card: { backgroundColor: C.bg, borderRadius: 14, padding: 16, gap: 12, ...shadow },
  title: { fontFamily: F.display, fontSize: 17, color: C.ink },
});
