import { router, useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AVOID, RECIPES } from '../../data/recipes';
import { EMPTY_FILTER, filterChips, fits, listModel, matchFilter, prefRank, prefSummary, searchText, type RecipeFilter } from '../../lib/logic';
import { track } from '../../lib/analytics';
import { recipeSeed } from '../../lib/shuffle';
import { usePro } from '../../lib/premium';
import { canPrep } from '../../lib/prepPlan';
import { useStore } from '../../lib/store';
import { H2, Muted, tap } from '../../ui/kit';
import { RecipeCard } from '../../ui/RecipeCard';
import { TopBar } from '../../ui/Screen';
import { C, F, RTL, shadow } from '../../ui/theme';
import { t, tn } from '../../i18n';

const AVOID_NAMES = Object.fromEntries(AVOID.map(([k, l]) => [k, l]));

export default function Recipes() {
  const { state, update } = useStore();
  const { need } = usePro();
  const [q, setQ] = useState('');
  const F = state.filter || EMPTY_FILTER;
  const setF = (f: RecipeFilter) => update((st) => ({ ...st, filter: f }));
  const params = useLocalSearchParams<{ cat?: string }>();
  // Links from other screens: ?cat=fav opens Favourites, ?cat=all starts fresh.
  useFocusEffect(useCallback(() => {
    if (!params.cat) return;
    if (params.cat === 'fav') router.push('/favourites');
    else update((st) => ({ ...st, filter: undefined }));
    router.setParams({ cat: undefined });
  }, [params.cat, update]));
  // Tapping the Recipes tab starts on all recipes, so a filter never quietly stays on.
  const navigation = useNavigation();
  useEffect(() => navigation.addListener('tabPress' as never, () => update((st) => ({ ...st, filter: undefined }))), [navigation, update]);
  const [all, setAll] = useState(false);
  // Meal prep on: only the dinners that can be cooked together, until "Show all".
  const [prepAll, setPrepAll] = useState(false);
  const prepOnly = !!state.prep?.on && !prepAll;
  const P = state.prefs;
  const chosen = state.plan.length;
  const toGet = chosen ? listModel(state).toGet : 0;
  // New random order every time the Recipes tab opens, so people see variety.
  const [seed, setSeed] = useState(recipeSeed);
  useFocusEffect(useCallback(() => { setSeed(recipeSeed()); }, []));
  const hidden = RECIPES.filter((r) => !fits(r, P)).length;
  const mine = useMemo(() => prefSummary(P, AVOID_NAMES), [P]);
  const chips = filterChips(F);

  const list = useMemo(() => {
    const qq = q.trim().toLowerCase();
    // Shuffle, but keep the broad order: favourite cuisines first, main meals before breakfast and snacks.
    const key = (id: string) => { let h = Math.floor(seed * 2 ** 31); for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0; return h; };
    const bucket = (r: (typeof RECIPES)[number]) => Math.floor(prefRank(r, P) / 1000);
    return RECIPES.filter((r) => (all || fits(r, P)) && (!prepOnly || canPrep(r.id)) && matchFilter(r, F) && (!qq || searchText(r).includes(qq)))
      .sort((a, b) => bucket(a) - bucket(b) || key(a.id) - key(b.id));
  }, [q, all, P, F, seed, prepOnly]);

  const removeChip = (g: keyof RecipeFilter, k: string) => {
    tap();
    setF(g === 'time' ? { ...F, time: 0 } : { ...F, [g]: (F[g] as string[]).filter((x) => x !== k) });
  };

  const header = (
    <View style={{ gap: 12, paddingBottom: 4 }}>
      <View style={s.searchRow}>
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={t('Search recipes')}
          placeholderTextColor={C.muted}
          style={s.search}
          returnKeyType="search"
          clearButtonMode="while-editing"
          accessibilityLabel={t('Search recipes')}
        />
        <Pressable accessibilityRole="button" accessibilityLabel={chips.length ? t('Filter, {n} on', { n: chips.length }) : t('Filter')} onPress={() => { tap(); router.push('/filter'); }} style={({ pressed }) => [s.filterBtn, pressed && { opacity: 0.7 }]}>
          <Ionicons name="options-outline" size={18} color={C.leaf} />
          <Text style={s.filterText}>{t('Filter')}</Text>
          {chips.length > 0 && <View style={s.badge}><Text style={s.badgeText}>{chips.length}</Text></View>}
        </Pressable>
      </View>
      {/* Two clear ways in: meals you love, and meals from what's in your kitchen. */}
      <View style={s.tiles}>
        <Pressable accessibilityRole="button" onPress={() => { tap(); track('favourites_opened', { count: state.favs.length }); router.push('/favourites'); }} style={({ pressed }) => [s.tile, s.tileFav, pressed && { opacity: 0.8 }]}>
          <Text style={s.tileTitle}>♥ {t('Favourites')}</Text>
          <Text style={s.tileSub} numberOfLines={1}>{state.favs.length ? tn(state.favs.length, '{n} meal', '{n} meals') : t('Tap ♡ to save meals')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => { tap(); if (!need('have')) return; track('have_opened', { picked: (state.fridge || []).length }); router.push('/have'); }} style={({ pressed }) => [s.tile, s.tileHave, pressed && { opacity: 0.8 }]}>
          <Text style={s.tileTitle}>🧺 {t('Use what I have')}</Text>
          <Text style={s.tileSub} numberOfLines={1}>{(state.fridge || []).length ? tn((state.fridge || []).length, '{n} thing at home', '{n} things at home') : t('Tick what’s in your kitchen')}</Text>
        </Pressable>
      </View>
      {/* A quiet line that shows the person's settings and opens them (only once they have some). */}
      {(mine.length > 0 || hidden > 0) && <View style={s.fitbar}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Edit my settings')} onPress={() => { tap(); router.push('/preferences'); }} style={s.prefLine}>
          <Ionicons name={mine.length ? 'options-outline' : 'sparkles-outline'} size={16} color={C.leaf} />
          <Text style={s.prefText} numberOfLines={1}>
            {mine.length ? <><Text style={s.prefLead}>{t('Settings:')} </Text>{mine.slice(0, 3).join(' · ')}{mine.length > 3 ? ` +${mine.length - 3}` : ''}</> : t('Set your diet and allergies')}
          </Text>
          <Ionicons name={RTL ? 'chevron-back' : 'chevron-forward'} size={16} color={C.muted} />
        </Pressable>
        {hidden > 0 && (
          <Pressable hitSlop={8} accessibilityRole="button" onPress={() => { tap(); setAll(!all); }}>
            <Text style={s.showAll}>{t(all ? 'Only mine' : 'Show all')}</Text>
          </Pressable>
        )}
      </View>}
      {state.prep?.on && (
        <View style={s.fitbar}>
          <View style={s.prefLine}>
            <Ionicons name="layers-outline" size={16} color={C.leaf} />
            <Text style={s.prefText} numberOfLines={1}><Text style={s.prefLead}>{t('Meal prep:')} </Text>{t(prepOnly ? 'dinners that keep well' : 'all recipes')}</Text>
          </View>
          <Pressable hitSlop={8} accessibilityRole="button" onPress={() => { tap(); setPrepAll(!prepAll); }}>
            <Text style={s.showAll}>{t(prepOnly ? 'All recipes' : 'Only these')}</Text>
          </Pressable>
        </View>
      )}
      {chips.length > 0 && (
        <View style={s.chips}>
          {chips.map(([g, k, l]) => (
            <Pressable key={g + k} accessibilityRole="button" accessibilityLabel={t('Remove {name}', { name: l })} onPress={() => removeChip(g, k)} style={s.on}>
              <Text style={s.onText}>{l}</Text>
              <Ionicons name="close" size={14} color={C.leaf} />
            </Pressable>
          ))}
          <Pressable hitSlop={8} accessibilityRole="button" onPress={() => { tap(); setF(EMPTY_FILTER); }} style={{ paddingVertical: 6, paddingHorizontal: 4 }}>
            <Text style={s.showAll}>{t('Clear')}</Text>
          </Pressable>
        </View>
      )}
      <H2>{chips.length || q ? tn(list.length, '{n} recipe', '{n} recipes') : t(prepOnly ? 'Meal prep dinners' : 'All recipes')} {!chips.length && !q && <Text style={s.count}>{list.length}</Text>}</H2>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <TopBar />
      <FlatList
        data={list}
        keyExtractor={(r) => r.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 10 }}
        contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: chosen ? 96 : 40 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={header}
        ListEmptyComponent={<Muted>{t(hidden && !all ? 'No recipes match. Try removing a filter or tap Show all.' : 'No recipes match. Try removing a filter.')}</Muted>}
        renderItem={({ item, index }) => (
          <>
            <RecipeCard r={item} />
            {index === list.length - 1 && list.length % 2 === 1 && <View style={{ flex: 1 }} />}
          </>
        )}
      />
      {/* Once meals are chosen, the next steps are one tap away. */}
      {chosen > 0 && (
        <View style={s.next}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('My meals, {n} chosen', { n: chosen })} onPress={() => { tap(); track('next_step_tapped', { to: 'my_meals', meals: chosen }); router.navigate('/'); }} style={({ pressed }) => [s.nextBtn, s.nextMain, pressed && { opacity: 0.8 }]}>
            <Ionicons name="restaurant-outline" size={18} color={C.leafInk} />
            <Text style={[s.nextText, { color: C.leafInk }]}>{t('My meals')} · {chosen}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={t('Grocery list, {n} to buy', { n: toGet })} onPress={() => { tap(); track('next_step_tapped', { to: 'list', meals: chosen }); router.navigate('/list'); }} style={({ pressed }) => [s.nextBtn, s.nextSoft, pressed && { opacity: 0.7 }]}>
            <Ionicons name="cart-outline" size={18} color={C.leaf} />
            <Text style={[s.nextText, { color: C.leaf }]}>{toGet ? `${t('Shop')} · ${toGet}` : t('Grocery list')}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  next: { position: 'absolute', left: 12, right: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.surface, borderRadius: 16, padding: 8, ...shadow, shadowOpacity: 0.12, elevation: 6 },
  nextBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 12, paddingVertical: 12 },
  nextMain: { backgroundColor: C.leaf },
  nextSoft: { backgroundColor: C.leafSoft },
  nextText: { fontFamily: F.semibold, fontSize: 15 },
  searchRow: { flexDirection: 'row', gap: 8 },
  filterBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1.5, borderColor: C.leaf, backgroundColor: C.leafSoft },
  filterText: { fontFamily: F.semibold, fontSize: 15, color: C.leaf },
  badge: { position: 'absolute', top: -7, right: -7, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: C.leaf, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { fontFamily: F.semibold, fontSize: 11, color: C.leafInk },
  tiles: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 12, gap: 2, ...shadow },
  tileFav: { backgroundColor: '#FDECEC' },
  tileHave: { backgroundColor: C.leafSoft },
  tileTitle: { fontFamily: F.display, fontSize: 16, color: C.ink },
  tileSub: { fontFamily: F.body, fontSize: 12, color: C.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  on: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 99, borderWidth: 1.5, borderColor: C.leaf, backgroundColor: C.leafSoft },
  onText: { fontFamily: F.semibold, fontSize: 13, color: C.leaf },
  search: { flex: 1, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: 12, paddingVertical: 11, paddingHorizontal: 12, fontFamily: F.body, fontSize: 15, color: C.ink },
  fitbar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  prefLine: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 12, backgroundColor: C.soft },
  prefText: { flex: 1, fontFamily: F.medium, fontSize: 13, color: C.ink },
  prefLead: { fontFamily: F.semibold, color: C.leaf },
  showAll: { fontFamily: F.semibold, fontSize: 13, color: C.leaf },
  count: { fontFamily: F.body, fontSize: 13, color: C.muted },
});
