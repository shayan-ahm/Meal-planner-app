import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AVOID, CATEGORIES, RECIPES } from '../../data/recipes';
import { fits, matchCategory, prefRank, prefSummary, searchText } from '../../lib/logic';
import { track } from '../../lib/analytics';
import { recipeSeed } from '../../lib/shuffle';
import { useStore } from '../../lib/store';
import { Chip, H2, Muted, tap } from '../../ui/kit';
import { RecipeCard } from '../../ui/RecipeCard';
import { TopBar } from '../../ui/Screen';
import { C, F } from '../../ui/theme';

const AVOID_NAMES = Object.fromEntries(AVOID.map(([k, l]) => [k, l]));

export default function Recipes() {
  const { state } = useStore();
  const [q, setQ] = useState('');
  const params = useLocalSearchParams<{ cat?: string }>();
  const [cat, setCat] = useState(params.cat || 'all');
  // A shortcut like "My favourites" on My meals opens this tab with ?cat=fav. Apply it once.
  useFocusEffect(useCallback(() => {
    if (params.cat) { setCat(params.cat); router.setParams({ cat: undefined }); }
  }, [params.cat]));
  const [all, setAll] = useState(false);
  const P = state.prefs;
  const hasFavs = state.favs.length > 0;
  // "My favourites" goes first once there are any.
  const cats = useMemo(() => (hasFavs ? [...CATEGORIES.filter(([k]) => k === 'fav'), ...CATEGORIES.filter(([k]) => k !== 'fav')] : CATEGORIES.filter(([k]) => k !== 'fav')), [hasFavs]);
  // New random order every time the Recipes tab opens, so people see variety.
  const [seed, setSeed] = useState(recipeSeed);
  useFocusEffect(useCallback(() => { setSeed(recipeSeed()); }, []));
  const hidden = RECIPES.filter((r) => !fits(r, P)).length;
  const mine = useMemo(() => prefSummary(P, AVOID_NAMES), [P]);
  // How many recipes each shortcut has for this person. Empty shortcuts are hidden.
  const counts = useMemo(() => {
    const fav = (id: string) => state.favs.includes(id);
    const pool = RECIPES.filter((r) => all || fits(r, P));
    return Object.fromEntries(cats.map(([k]) => [k, pool.filter((r) => matchCategory(r, k, fav)).length]));
  }, [cats, all, P, state.favs]);
  const shown = cats.filter(([k]) => counts[k] > 0 || k === cat);
  const cols = shown.reduce<(typeof cats)[]>((acc, c, i) => { if (i % 2 === 0) acc.push([c]); else acc[acc.length - 1].push(c); return acc; }, []);

  const list = useMemo(() => {
    const fav = (id: string) => state.favs.includes(id);
    const qq = q.trim().toLowerCase();
    // Shuffle, but keep the broad order: favourite cuisines first, main meals before breakfast and snacks.
    const key = (id: string) => { let h = Math.floor(seed * 2 ** 31); for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0; return h; };
    const bucket = (r: (typeof RECIPES)[number]) => Math.floor(prefRank(r, P) / 1000);
    return RECIPES.filter((r) => (all || fits(r, P)) && matchCategory(r, cat, fav) && (!qq || searchText(r).includes(qq)))
      .sort((a, b) => bucket(a) - bucket(b) || key(a.id) - key(b.id));
  }, [q, cat, all, P, state, seed]);

  const title = cat !== 'all' ? cats.find((c) => c[0] === cat)?.[2] || '' : '';
  const planned = state.plan.length;

  const header = (
    <View style={{ gap: 12, paddingBottom: 4 }}>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="Search recipes or ingredients"
        placeholderTextColor={C.muted}
        style={s.search}
        returnKeyType="search"
        clearButtonMode="while-editing"
        accessibilityLabel="Search recipes"
      />
      {/* A quiet line that shows the person's preferences and opens them. */}
      <View style={s.fitbar}>
        <Pressable accessibilityRole="button" accessibilityLabel="Edit my preferences" onPress={() => { tap(); router.push('/preferences'); }} style={s.prefLine}>
          <Ionicons name={mine.length ? 'options-outline' : 'sparkles-outline'} size={16} color={C.leaf} />
          <Text style={s.prefText} numberOfLines={1}>
            {mine.length ? <><Text style={s.prefLead}>For you: </Text>{mine.slice(0, 3).join(' · ')}{mine.length > 3 ? ` +${mine.length - 3}` : ''}</> : 'Set your diet and allergies'}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={C.muted} />
        </Pressable>
        {hidden > 0 && (
          <Pressable hitSlop={8} accessibilityRole="button" onPress={() => { tap(); setAll(!all); }}>
            <Text style={s.showAll}>{all ? 'Only mine' : 'Show all'}</Text>
          </Pressable>
        )}
      </View>
      {/* Shortcuts: two rows that scroll sideways, each with how many meals it has for you. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }} style={{ marginHorizontal: -16 }}>
        {cols.map((col) => (
          <View key={col[0][0]} style={{ gap: 8 }}>
            {col.map(([k, e, l]) => {
              const on = cat === k;
              return (
                <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${l}, ${counts[k] || 0} recipes`} onPress={() => { tap(); if (!on) track('recipes_filtered', { category: k }); setCat(on ? 'all' : k); }} style={[s.cat, on && s.catOn]}>
                  <View style={[s.catEmoji, on && { backgroundColor: 'rgba(255,255,255,0.22)' }]}><Text style={{ fontSize: 20 }}>{e}</Text></View>
                  <View style={{ flexShrink: 1 }}>
                    <Text style={[s.catText, on && { color: C.leafInk }]} numberOfLines={1}>{l}</Text>
                    <Text style={[s.catCount, on && { color: C.leafInk, opacity: 0.85 }]}>{counts[k] || 0} {counts[k] === 1 ? 'recipe' : 'recipes'}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
      <View style={s.resHead}>
        <H2 style={{ flex: 1 }}>{title || 'All recipes'} <Text style={s.count}>{list.length}</Text></H2>
        {!!title && <Chip label="Clear" onPress={() => setCat('all')} />}
      </View>
      {planned > 0 && <Muted>Tap + to add a meal. {planned} in your plan.</Muted>}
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
        contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={header}
        ListEmptyComponent={<Muted>No recipes match. Try another category{hidden && !all ? ' or tap Show all' : ''}.</Muted>}
        renderItem={({ item, index }) => (
          <>
            <RecipeCard r={item} />
            {index === list.length - 1 && list.length % 2 === 1 && <View style={{ flex: 1 }} />}
          </>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  search: { borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: 12, paddingVertical: 11, paddingHorizontal: 12, fontFamily: F.body, fontSize: 15, color: C.ink },
  fitbar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  prefLine: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 12, backgroundColor: C.soft },
  prefText: { flex: 1, fontFamily: F.medium, fontSize: 13, color: C.ink },
  prefLead: { fontFamily: F.semibold, color: C.leaf },
  showAll: { fontFamily: F.semibold, fontSize: 13, color: C.leaf },
  cat: { width: 164, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingLeft: 8, paddingRight: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: 14 },
  catOn: { backgroundColor: C.leaf, borderColor: C.leaf },
  catEmoji: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' },
  catText: { fontFamily: F.semibold, fontSize: 13, lineHeight: 17, color: C.ink },
  catCount: { fontFamily: F.body, fontSize: 11, lineHeight: 15, color: C.muted },
  resHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  count: { fontFamily: F.body, fontSize: 13, color: C.muted },
});
