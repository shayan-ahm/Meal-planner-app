import { router, useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AVOID, CATEGORIES, RECIPES } from '../../data/recipes';
import { fits, HAVE_GROUPS, listModel, haveCount, matchCategory, prefRank, prefSummary, searchText, shortName, usesWhatIHave } from '../../lib/logic';
import { track } from '../../lib/analytics';
import { recipeSeed } from '../../lib/shuffle';
import { usePro } from '../../lib/premium';
import { useStore } from '../../lib/store';
import { Button, Chip, H2, Muted, tap } from '../../ui/kit';
import { RecipeCard } from '../../ui/RecipeCard';
import { TopBar } from '../../ui/Screen';
import { C, F, shadow } from '../../ui/theme';

const IN_SETTINGS = ['hp', 'loCal', 'vegan', 'keto', 'loC', 'gf', 'df'];
const AVOID_NAMES = Object.fromEntries(AVOID.map(([k, l]) => [k, l]));

export default function Recipes() {
  const { state, update } = useStore();
  const { need } = usePro();
  const fridge = useMemo(() => state.fridge || [], [state.fridge]);
  const [q, setQ] = useState('');
  const params = useLocalSearchParams<{ cat?: string }>();
  const [cat, setCat] = useState(params.cat || 'all');
  // A shortcut like "My favourites" on My meals opens this tab with ?cat=fav. Apply it once.
  useFocusEffect(useCallback(() => {
    if (params.cat) { setCat(params.cat); router.setParams({ cat: undefined }); }
  }, [params.cat]));
  // Coming back from another tab always starts on All recipes, so a chip picked earlier (like
  // My favourites) never quietly stays on and makes it look like there are only a few meals.
  // Links from other tabs pass ?cat=all for the same reason.
  const navigation = useNavigation();
  useEffect(() => navigation.addListener('tabPress' as never, () => setCat('all')), [navigation]);
  const [all, setAll] = useState(false);
  const P = state.prefs;
  const chosen = state.plan.length;
  const toGet = chosen ? listModel(state).toGet : 0;
  // "My favourites" comes first, and only once there is at least one.
  // The chips are for "what do I feel like": kinds of meals. Diet and nutrition (vegan, keto,
  // high protein, gluten-free...) live in Settings, so they aren't repeated here.
  const cats = useMemo((): [string, string, string][] => [...CATEGORIES.filter(([k]) => k === 'fav'), ['have', '🧺', 'Use what I have'], ...CATEGORIES.filter(([k]) => k !== 'fav' && !IN_SETTINGS.includes(k))], []);
  // New random order every time the Recipes tab opens, so people see variety.
  const [seed, setSeed] = useState(recipeSeed);
  useFocusEffect(useCallback(() => { setSeed(recipeSeed()); }, []));
  const hidden = RECIPES.filter((r) => !fits(r, P)).length;
  const mine = useMemo(() => prefSummary(P, AVOID_NAMES), [P]);
  // How many recipes each shortcut has for this person. Empty shortcuts are hidden.
  const counts = useMemo(() => {
    const fav = (id: string) => state.favs.includes(id);
    const pool = RECIPES.filter((r) => all || fits(r, P));
    return { ...Object.fromEntries(cats.map(([k]) => [k, pool.filter((r) => matchCategory(r, k, fav)).length])), all: pool.length } as Record<string, number>;
  }, [cats, all, P, state.favs]);
  // Shortcuts with no recipes are hidden, and so are ones that would show everything (Veggie for a vegetarian).
  const shown = cats.filter(([k]) => (k === 'fav' ? state.favs.length > 0 : k === 'have' || (counts[k] > 0 && counts[k] < counts.all)) || k === cat);

  const list = useMemo(() => {
    const fav = (id: string) => state.favs.includes(id);
    const qq = q.trim().toLowerCase();
    // Shuffle, but keep the broad order: favourite cuisines first, main meals before breakfast and snacks.
    const key = (id: string) => { let h = Math.floor(seed * 2 ** 31); for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0; return h; };
    const bucket = (r: (typeof RECIPES)[number]) => Math.floor(prefRank(r, P) / 1000);
    // "Use what I have": meals that use the most of your ingredients first.
    if (cat === 'have') {
      return RECIPES.filter((r) => (all || fits(r, P)) && usesWhatIHave(r, fridge) && (!qq || searchText(r).includes(qq)))
        .sort((a, b) => haveCount(b, fridge) - haveCount(a, fridge) || a.i.length - b.i.length || key(a.id) - key(b.id));
    }
    return RECIPES.filter((r) => (all || fits(r, P)) && matchCategory(r, cat, fav) && (!qq || searchText(r).includes(qq)))
      .sort((a, b) => bucket(a) - bucket(b) || key(a.id) - key(b.id));
  }, [q, cat, all, P, state, seed, fridge]);
  // The ingredient picker is open until the person taps "Show meals"; it opens on its own when nothing is picked.
  const [openPick, setHaveOpen] = useState(false);
  const haveOpen = openPick || fridge.length === 0;
  const toggleHave = (id: string) => { tap(); setHaveOpen(true); update((st) => { const f = st.fridge || []; return { ...st, fridge: f.includes(id) ? f.filter((x) => x !== id) : [...f, id] }; }); };

  const title = cat !== 'all' ? cats.find((c) => c[0] === cat)?.[2] || '' : '';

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
      {/* A quiet line that shows the person's preferences and opens them (only once they have some). */}
      {(mine.length > 0 || hidden > 0) && <View style={s.fitbar}>
        <Pressable accessibilityRole="button" accessibilityLabel="Edit my settings" onPress={() => { tap(); router.push('/preferences'); }} style={s.prefLine}>
          <Ionicons name={mine.length ? 'options-outline' : 'sparkles-outline'} size={16} color={C.leaf} />
          <Text style={s.prefText} numberOfLines={1}>
            {mine.length ? <><Text style={s.prefLead}>Settings: </Text>{mine.slice(0, 3).join(' · ')}{mine.length > 3 ? ` +${mine.length - 3}` : ''}</> : 'Set your diet and allergies'}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={C.muted} />
        </Pressable>
        {hidden > 0 && (
          <Pressable hitSlop={8} accessibilityRole="button" onPress={() => { tap(); setAll(!all); }}>
            <Text style={s.showAll}>{all ? 'Only mine' : 'Show all'}</Text>
          </Pressable>
        )}
      </View>}
      {/* Shortcuts: one row of chips that scrolls sideways. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }} style={{ marginHorizontal: -16 }}>
        {shown.map(([k, e, l]) => {
          const on = cat === k;
          return (
            <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${l}, ${counts[k] || 0} recipes`} onPress={() => { tap(); if (!on && k === 'have' && !need('have')) return; if (!on) track('recipes_filtered', { category: k }); setHaveOpen(false); setCat(on ? 'all' : k); }} style={[s.cat, on && s.catOn]}>
              <Text style={{ fontSize: 15 }}>{e}</Text>
              <Text style={[s.catText, on && { color: C.leafInk }]} numberOfLines={1}>{l}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {cat === 'have' && (haveOpen ? (
        <View style={s.have}>
          <Text style={s.haveTitle}>What do you have at home?</Text>
          {HAVE_GROUPS.map(([g, ids]) => (
            <View key={g} style={{ gap: 6 }}>
              <Text style={s.haveSub}>{g}</Text>
              <View style={s.haveChips}>
                {ids.map((id) => <Chip key={id} label={shortName(id)} on={fridge.includes(id)} onPress={() => toggleHave(id)} />)}
              </View>
            </View>
          ))}
          {fridge.length > 0 && (
            <View style={s.haveFoot}>
              <Pressable hitSlop={8} onPress={() => { tap(); update((st) => ({ ...st, fridge: [] })); }}><Text style={s.showAll}>Clear all</Text></Pressable>
              <Button title={list.length ? `Show ${list.length} ${list.length === 1 ? 'meal' : 'meals'}` : 'No meals yet'} style={{ flex: 1 }} onPress={() => { tap(); setHaveOpen(false); }} />
            </View>
          )}
        </View>
      ) : (
        <Pressable style={s.haveShut} accessibilityRole="button" accessibilityLabel="Change what I have" onPress={() => { tap(); setHaveOpen(true); }}>
          <Text style={s.haveList} numberOfLines={2}><Text style={{ fontFamily: F.semibold }}>You have: </Text>{fridge.map(shortName).join(', ')}</Text>
          <Text style={s.showAll}>Change</Text>
        </Pressable>
      ))}
      <View style={s.resHead}>
        <H2 style={{ flex: 1 }}>{cat === 'have' ? (fridge.length ? 'Meals that use them' : 'Pick a few above') : title || 'All recipes'} {(cat !== 'have' || fridge.length > 0) && <Text style={s.count}>{list.length}</Text>}</H2>
        {!!title && <Chip label="Clear" onPress={() => setCat('all')} />}
      </View>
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
        ListEmptyComponent={cat === 'have' ? (fridge.length ? <Muted>No meals use these yet. Try adding a protein or a vegetable.</Muted> : undefined) : cat === 'fav' && !q
          ? <View style={s.favEmpty}><Text style={{ fontSize: 28 }}>♡</Text><Text style={s.favEmptyTitle}>No favourites yet</Text><Muted style={{ textAlign: 'center' }}>Tap the heart on any recipe to keep it here.</Muted></View>
          : <Muted>No recipes match. Try another category{hidden && !all ? ' or tap Show all' : ''}.</Muted>}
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
          <Pressable accessibilityRole="button" accessibilityLabel={`My meals, ${chosen} chosen`} onPress={() => { tap(); track('next_step_tapped', { to: 'my_meals', meals: chosen }); router.navigate('/'); }} style={({ pressed }) => [s.nextBtn, s.nextMain, pressed && { opacity: 0.8 }]}>
            <Ionicons name="restaurant-outline" size={18} color={C.leafInk} />
            <Text style={[s.nextText, { color: C.leafInk }]}>My meals · {chosen}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Grocery list, ${toGet} to buy`} onPress={() => { tap(); track('next_step_tapped', { to: 'list', meals: chosen }); router.navigate('/list'); }} style={({ pressed }) => [s.nextBtn, s.nextSoft, pressed && { opacity: 0.7 }]}>
            <Ionicons name="cart-outline" size={18} color={C.leaf} />
            <Text style={[s.nextText, { color: C.leaf }]}>{toGet ? `Shop · ${toGet}` : 'Grocery list'}</Text>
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
  search: { borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: 12, paddingVertical: 11, paddingHorizontal: 12, fontFamily: F.body, fontSize: 15, color: C.ink },
  fitbar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  prefLine: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 12, backgroundColor: C.soft },
  prefText: { flex: 1, fontFamily: F.medium, fontSize: 13, color: C.ink },
  prefLead: { fontFamily: F.semibold, color: C.leaf },
  showAll: { fontFamily: F.semibold, fontSize: 13, color: C.leaf },
  cat: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: 99 },
  catOn: { backgroundColor: C.leaf, borderColor: C.leaf },
  catText: { fontFamily: F.semibold, fontSize: 14, color: C.ink },
  favEmpty: { alignItems: 'center', gap: 4, paddingVertical: 32 },
  favEmptyTitle: { fontFamily: F.semibold, fontSize: 16, color: C.ink },
  resHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  have: { gap: 10, backgroundColor: C.surface, borderRadius: 16, padding: 14 },
  haveTitle: { fontFamily: F.semibold, fontSize: 16, color: C.ink },
  haveSub: { fontFamily: F.semibold, fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', color: C.muted },
  haveFoot: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 4 },
  haveShut: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14 },
  haveList: { flex: 1, fontFamily: F.body, fontSize: 14, lineHeight: 19, color: C.ink },
  haveChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  count: { fontFamily: F.body, fontSize: 13, color: C.muted },
});
