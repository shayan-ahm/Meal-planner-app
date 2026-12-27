// "Use what I have": tick what's in your kitchen, see the meals that use the most of it,
// and what each one still needs from the store.
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { RECIPES } from '../data/recipes';
import { fits, HAVE_GROUPS, haveCount, shortName, stillToBuy, usesWhatIHave } from '../lib/logic';
import { useStore } from '../lib/store';
import { Chip, Muted, tap } from '../ui/kit';
import { RecipeCard } from '../ui/RecipeCard';
import { C, F, shadow, ls } from '../ui/theme';
import { t } from '../i18n';

const SHOW = 6;

export default function Have() {
  const { state, update } = useStore();
  const fridge = useMemo(() => state.fridge || [], [state.fridge]);
  const [more, setMore] = useState<string[]>([]);
  const toggle = (id: string) => { tap(); update((st) => { const f = st.fridge || []; return { ...st, fridge: f.includes(id) ? f.filter((x) => x !== id) : [...f, id] }; }); };
  const list = useMemo(() => RECIPES.filter((r) => fits(r, state.prefs) && usesWhatIHave(r, fridge))
    .sort((a, b) => haveCount(b, fridge) - haveCount(a, fridge) || stillToBuy(a, fridge).length - stillToBuy(b, fridge).length), [fridge, state.prefs]);

  const header = (
    <View style={{ gap: 14, paddingBottom: 4 }}>
      <View style={s.card}>
        <View style={s.head}>
          <Text style={s.title}>{t('What’s in your kitchen?')}</Text>
          {fridge.length > 0 && <Pressable hitSlop={8} accessibilityRole="button" onPress={() => { tap(); update((st) => ({ ...st, fridge: [] })); }}><Text style={s.link}>{t('Clear')}</Text></Pressable>}
        </View>
        {HAVE_GROUPS.map(([g, ids]) => {
          const open = more.includes(g);
          // Picked ones always show, plus the most common few until "more" is tapped.
          const shown = open ? ids : ids.filter((id, i) => i < SHOW || fridge.includes(id));
          return (
            <View key={g} style={{ gap: 6 }}>
              <Text style={s.sub}>{t(g)}</Text>
              <View style={s.chips}>
                {shown.map((id) => <Chip key={id} label={shortName(id)} on={fridge.includes(id)} onPress={() => toggle(id)} />)}
                {!open && ids.length > shown.length && <Chip label={t('+{n} more', { n: ids.length - shown.length })} onPress={() => setMore([...more, g])} />}
              </View>
            </View>
          );
        })}
      </View>
      {fridge.length > 0 && <Text style={s.h2}>{t(list.length ? 'Best matches' : 'No meals use these yet')}</Text>}
    </View>
  );

  return (
    <FlatList
      style={{ backgroundColor: C.surface }}
      data={fridge.length ? list : []}
      keyExtractor={(r) => r.id}
      numColumns={2}
      columnWrapperStyle={{ gap: 10 }}
      contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 40 }}
      ListHeaderComponent={header}
      ListEmptyComponent={<Muted style={{ textAlign: 'center' }}>{t(fridge.length ? 'Try adding a protein or a vegetable.' : 'Tick a few things and the best meals show up here.')}</Muted>}
      renderItem={({ item, index }) => {
        const buy = stillToBuy(item, fridge);
        const n = haveCount(item, fridge);
        return (
          <>
            <RecipeCard r={item} note={
              <View style={{ gap: 1, marginTop: 2 }}>
                <Text style={s.uses}>✓ {t('Uses {n} of yours', { n })}</Text>
                <Text style={s.buy} numberOfLines={2}>{buy.length ? t('Buy {n}: {list}', { n: buy.length, list: buy.slice(0, 2).join(t(', ')) + (buy.length > 2 ? ` +${buy.length - 2}` : '') }) : t('Nothing to buy')}</Text>
              </View>
            } />
            {index === list.length - 1 && list.length % 2 === 1 && <View style={{ flex: 1 }} />}
          </>
        );
      }}
    />
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.bg, borderRadius: 18, padding: 14, gap: 10, ...shadow },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: F.display, fontSize: 17, color: C.ink },
  link: { fontFamily: F.semibold, fontSize: 14, color: C.leaf },
  sub: { fontFamily: F.semibold, fontSize: 12, letterSpacing: ls(0.6), textTransform: 'uppercase', color: C.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  h2: { fontFamily: F.display, fontSize: 19, color: C.ink },
  uses: { fontFamily: F.semibold, fontSize: 12, color: C.leaf },
  buy: { fontFamily: F.body, fontSize: 12, color: C.muted },
});
