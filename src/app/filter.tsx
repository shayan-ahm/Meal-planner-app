// Filter for Recipes: "what do I feel like today". Settings hold the always-on rules (diet, allergies);
// this is only for browsing, and starts fresh each time the Recipes tab is opened.
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CUISINES, RECIPES } from '../data/recipes';
import { track } from '../lib/analytics';
import { EMPTY_FILTER, FILTER_GROUPS, FILTER_TIMES, filterCount, fits, matchFilter, type RecipeFilter } from '../lib/logic';
import { useStore } from '../lib/store';
import { Button, Chip, tap } from '../ui/kit';
import { Chips, Segments, Sub, toggle } from '../ui/SettingsKit';
import { C, F } from '../ui/theme';
import { t, tn } from '../i18n';

export default function Filter() {
  const { state, update } = useStore();
  const insets = useSafeAreaInsets();
  const Fl = state.filter || EMPTY_FILTER;
  const set = (patch: Partial<RecipeFilter>) => update((st) => ({ ...st, filter: { ...(st.filter || EMPTY_FILTER), ...patch } }));
  const n = useMemo(() => RECIPES.filter((r) => fits(r, state.prefs) && matchFilter(r, Fl)).length, [state.prefs, Fl]);
  const done = () => { tap(); track('recipes_filtered', { filters: filterCount(Fl), results: n }); router.back(); };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 100 + insets.bottom }}>
        <View style={s.head}>
          <Text style={s.title}>{t('Filter')}</Text>
          {filterCount(Fl) > 0 && (
            <Pressable hitSlop={10} accessibilityRole="button" onPress={() => { tap(); update((st) => ({ ...st, filter: undefined })); }}>
              <Text style={s.reset}>{t('Reset')}</Text>
            </Pressable>
          )}
        </View>
        <View style={s.group}>
          <Sub>{t('Time')}</Sub>
          <Segments value={Fl.time} onChange={(time) => set({ time })} options={FILTER_TIMES.map(([v, l]) => [v, v ? t('{n} min', { n: v }) : t(l)])} />
        </View>
        {FILTER_GROUPS.map((g) => (
          <View key={g.k} style={s.group}>
            <Sub>{t(g.title)}</Sub>
            <Chips>{g.opts.map(([k, e, l]) => <Chip key={k} label={`${e} ${t(l)}`} on={Fl[g.k].includes(k)} onPress={() => set({ [g.k]: toggle(Fl[g.k], k) })} />)}</Chips>
          </View>
        ))}
        <View style={s.group}>
          <Sub>{t('Cuisine')}</Sub>
          <Chips>{CUISINES.map((c) => <Chip key={c} label={t(c)} on={Fl.cui.includes(c)} onPress={() => set({ cui: toggle(Fl.cui, c) })} />)}</Chips>
        </View>
      </ScrollView>
      <View style={[s.bar, { paddingBottom: 12 + insets.bottom }]}>
        <Button big title={n ? tn(n, 'Show {n} recipe', 'Show {n} recipes') : t('No recipes match')} onPress={done} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: F.displayBold, fontSize: 24, color: C.ink },
  reset: { fontFamily: F.semibold, fontSize: 15, color: C.leaf },
  group: { gap: 10 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 10, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line },
});
