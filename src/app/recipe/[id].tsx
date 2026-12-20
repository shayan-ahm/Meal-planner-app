import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AVOID } from '../../data/recipes';
import { STEP_TITLES } from '../../data/steps';
import { track } from '../../lib/analytics';
import { info, ingredientLine, portionOf, recipe, scaledMacro } from '../../lib/logic';
import { mealRoom, usePro } from '../../lib/premium';
import { actions, useStore } from '../../lib/store';
import { Button, ChefTip, H2, H3, Muted, Photo, Stepper, T, Tag, servingsLabel, tap } from '../../ui/kit';
import { C, F } from '../../ui/theme';

export default function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = recipe(String(id));
  const { state, update } = useStore();
  const { pro, need } = usePro();
  const entry = state.plan.find((p) => p.r === id);
  const [serv, setServ] = useState(entry?.s ?? state.hh);
  const [note, setNote] = useState('');
  const insets = useSafeAreaInsets();
  useEffect(() => { if (r) track('recipe_viewed', { recipe: r.id, in_plan: !!entry }); }, [r?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!r) return <View style={{ padding: 24 }}><T>Recipe not found.</T></View>;

  const f = info(r);
  const allergens = AVOID.filter(([k, , kind]) => kind === 'a' && f.avoids.has(k)).map(([, l]) => l);
  const rv = state.reviews[r.id];
  const stars = rv?.stars || 0;
  const m = f.macro;
  // Advanced "My portion": the person's own serving, sized to their target.
  const portion = portionOf(state, r);
  const pm = scaledMacro(state, r);
  const fav = state.favs.includes(r.id);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={[s.main, { paddingBottom: 120 + insets.bottom }]} keyboardShouldPersistTaps="handled">
        <View style={s.head}>
          <H2 style={{ flex: 1 }}>{r.n}</H2>
          <Pressable hitSlop={8} accessibilityRole="button" accessibilityLabel={fav ? 'Remove from favourites' : 'Add to favourites'} accessibilityState={{ selected: fav }} onPress={() => { tap(); track('favourite_toggled', { recipe: r.id, on: !fav, from: 'details' }); update(actions.toggleFav(r.id)); }} style={[s.round, fav && s.favOn]}>
            <Ionicons name={fav ? 'heart' : 'heart-outline'} size={20} color={fav ? C.warn : C.ink} />
          </Pressable>
          <Pressable hitSlop={8} accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} style={s.round}>
            <Ionicons name="close" size={22} color={C.ink} />
          </Pressable>
        </View>
        <Photo r={r} style={s.hero} />
        {!!f.about && <T>{f.about}</T>}

        <View style={s.facts}>
          <Ionicons name="time-outline" size={16} color={C.muted} />
          <Text style={s.factVal}>{r.t} min</Text>
          <Text style={s.dot}>·</Text>
          <Ionicons name="flame-outline" size={16} color={C.muted} />
          <Text style={s.factVal}>{f.eq.join(', ')}</Text>
        </View>

        {f.labels.length > 0 && <View style={s.tags}>{f.labels.map((l) => <Tag key={l} label={l} />)}</View>}
        {allergens.length > 0 && <Muted>Contains: {allergens.join(', ')}</Muted>}

        <H3>Nutrition per serving</H3>
        {m ? (
          <View style={s.nut}>
            {([['kcal', m.kcal], ['protein', m.prot + 'g'], ['carbs', m.carb + 'g'], ['fat', m.fat + 'g'], ['fiber', m.fib + 'g'], ['sugar', m.sug + 'g']] as const).map(([l, v]) => (
              <View key={l} style={s.nutCell}><Text style={s.nutVal}>{v}</Text><Muted>{l}</Muted></View>
            ))}
          </View>
        ) : <Muted>Nutrition isn’t available for this recipe yet.</Muted>}
        {portion !== 1 && pm && (
          <Text style={s.portion}>Your portion ×{portion}: {pm.kcal} kcal, {pm.prot}g protein. The cooking steps and grocery list include it.</Text>
        )}
        <Muted style={{ fontSize: 11 }}>Estimates from typical ingredient values, not medical or diet advice.</Muted>

        <View style={s.head}>
          <H3 style={{ flex: 1 }}>Ingredients</H3>
          <Stepper value={serv} label={servingsLabel(serv)} onChange={setServ} />
        </View>
        <View style={{ gap: 6 }}>
          {r.i.map(([iid, q]) => <T key={iid}>•  {ingredientLine(iid, q, serv, state.prefs.units)}</T>)}
        </View>

        <H3>Steps</H3>
        <View style={{ gap: 10 }}>
          {r.s.map((st, k) => (
            <View key={k} style={s.step}>
              <Text style={s.stepNo}>{k + 1}</Text>
              <View style={{ flex: 1, gap: 2 }}>
                {!!STEP_TITLES[r.id]?.[k] && <Text style={s.stepTitle}>{STEP_TITLES[r.id][k]}</Text>}
                <T>{st}</T>
              </View>
            </View>
          ))}
        </View>
        <ChefTip text={f.tip} />

        <H3>Your rating</H3>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} hitSlop={4} accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`} onPress={() => { tap(); track('recipe_rated', { recipe: r.id, stars: n === stars ? 0 : n, from: 'details' }); update(actions.rate(r.id, n === stars ? 0 : n)); }}>
              <Text style={[s.star, n <= stars && { color: C.star }]}>★</Text>
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Add a note, like “less salt next time”"
            placeholderTextColor={C.muted}
            style={s.input}
            onSubmitEditing={() => { if (note.trim()) { track('note_added', { recipe: r.id }); update(actions.addNote(r.id, note.trim())); setNote(''); } }}
          />
          <Button title="Save" kind="ghost" onPress={() => { if (note.trim()) { track('note_added', { recipe: r.id }); update(actions.addNote(r.id, note.trim())); setNote(''); } }} />
        </View>
        {rv?.notes.map((n) => (
          <View key={n.at} style={s.note}>
            <T>{n.t}</T>
            <Muted style={{ fontSize: 11 }}>{new Date(n.at).toLocaleDateString()}</Muted>
          </View>
        ))}
      </ScrollView>

      <View style={[s.cta, { paddingBottom: 12 + insets.bottom }]}>
        {entry && entry.s === serv ? (
          <>
            <Button title="Remove" kind="ghost" style={{ flex: 1 }} onPress={() => { track('meal_removed', { recipe: r.id, from: 'details' }); update(actions.removeMeal(r.id)); }} />
            <Button title="Cook now" style={{ flex: 1.6 }} onPress={() => { track('cook_started', { recipe: r.id, from: 'details', in_plan: true }); router.replace(`/cook/${r.id}?s=${serv}`); }} />
          </>
        ) : (
          <>
            <Button title="Cook now" kind="ghost" style={{ flex: 1 }} onPress={() => { track('cook_started', { recipe: r.id, from: 'details', in_plan: !!entry }); router.replace(`/cook/${r.id}?s=${serv}`); }} />
            <Button title={entry ? 'Update servings' : 'Add to my meals'} style={{ flex: 1.6 }} onPress={() => { if (!entry && !mealRoom(state, pro) && !need('meals')) return; track(entry ? 'servings_changed' : 'meal_added', { recipe: r.id, from: 'details', servings: serv }); update(actions.addMeal(r.id, serv)); router.back(); }} />
          </>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  portion: { fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: C.leaf, backgroundColor: C.leafSoft, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10, overflow: 'hidden' },
  main: { padding: 16, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  round: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  favOn: { backgroundColor: '#FDECEC' },
  hero: { width: '100%', aspectRatio: 4 / 3, borderRadius: 14, backgroundColor: C.leafSoft },
  facts: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  factVal: { fontFamily: F.medium, fontSize: 14, color: C.ink },
  dot: { color: C.muted, marginHorizontal: 4 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  step: { flexDirection: 'row', gap: 10 },
  stepTitle: { fontFamily: F.semibold, fontSize: 15, color: C.ink },
  stepNo: { width: 24, height: 24, borderRadius: 12, backgroundColor: C.leafSoft, color: C.leaf, textAlign: 'center', lineHeight: 24, fontFamily: F.semibold, fontSize: 13, overflow: 'hidden' },
  nut: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  nutCell: { flexBasis: '31%', flexGrow: 1, backgroundColor: C.surface, borderRadius: 12, padding: 8, alignItems: 'center' },
  nutVal: { fontFamily: F.display, fontSize: 18, color: C.ink },
  star: { fontSize: 32, color: C.line },
  input: { flex: 1, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, fontFamily: F.body, fontSize: 14, color: C.ink },
  note: { backgroundColor: C.surface, borderRadius: 12, padding: 10, gap: 2 },
  cta: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 10, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line },
});
