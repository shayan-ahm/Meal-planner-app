import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AVOID } from '../../data/recipes';
import { track } from '../../lib/analytics';
import { aboutOf, info, ingredientLine, recipe, rName, stepText, stepTitle, timeText, tipOf } from '../../lib/logic';
import { mealRoom, usePro } from '../../lib/premium';
import { actions, useStore } from '../../lib/store';
import { Button, ChefTip, H2, H3, Muted, Photo, Stepper, T, Tag, servingsLabel, tap } from '../../ui/kit';
import { PrepNote } from '../../ui/PrepKit';
import { C, F } from '../../ui/theme';
import { locale, t, tn } from '../../i18n';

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
  if (!r) return <View style={{ padding: 24 }}><T>{t('Recipe not found.')}</T></View>;

  const f = info(r);
  const allergens = AVOID.filter(([k, , kind]) => kind === 'a' && f.avoids.has(k)).map(([, l]) => t(l));
  const rv = state.reviews[r.id];
  const stars = rv?.stars || 0;
  const m = f.macro;
  const fav = state.favs.includes(r.id);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={[s.main, { paddingBottom: 120 + insets.bottom }]} keyboardShouldPersistTaps="handled">
        <View style={s.head}>
          <H2 style={{ flex: 1 }}>{rName(r)}</H2>
          <Pressable hitSlop={8} accessibilityRole="button" accessibilityLabel={t(fav ? 'Remove from favourites' : 'Add to favourites')} accessibilityState={{ selected: fav }} onPress={() => { tap(); track('favourite_toggled', { recipe: r.id, on: !fav, from: 'details' }); update(actions.toggleFav(r.id)); }} style={[s.round, fav && s.favOn]}>
            <Ionicons name={fav ? 'heart' : 'heart-outline'} size={20} color={fav ? C.warn : C.ink} />
          </Pressable>
          <Pressable hitSlop={8} accessibilityRole="button" accessibilityLabel={t('Close')} onPress={() => router.back()} style={s.round}>
            <Ionicons name="close" size={22} color={C.ink} />
          </Pressable>
        </View>
        <Photo r={r} style={s.hero} />
        {!!aboutOf(r) && <T>{aboutOf(r)}</T>}

        <View style={s.facts}>
          <Ionicons name="time-outline" size={16} color={C.muted} />
          <Text style={s.factVal}>{timeText(r.t)}</Text>
          <Text style={s.dot}>·</Text>
          <Ionicons name="flame-outline" size={16} color={C.muted} />
          <Text style={s.factVal}>{f.eq.map((e) => t(e)).join(t(', '))}</Text>
        </View>

        {state.prep?.on && <PrepNote id={r.id} />}
        {f.labels.length > 0 && <View style={s.tags}>{f.labels.map((l) => <Tag key={l} label={l} />)}</View>}
        {allergens.length > 0 && <Muted>{t('Contains: {list}', { list: allergens.join(t(', ')) })}</Muted>}

        <H3>{t('Nutrition per serving')}</H3>
        {m ? (
          <View style={s.nut}>
            {([['kcal', m.kcal], ['protein', m.prot + t('g')], ['carbs', m.carb + t('g')], ['fat', m.fat + t('g')], ['fiber', m.fib + t('g')], ['sugar', m.sug + t('g')]] as const).map(([l, v]) => (
              <View key={l} style={s.nutCell}><Text style={s.nutVal}>{v}</Text><Muted>{t(l)}</Muted></View>
            ))}
          </View>
        ) : <Muted>{t('Nutrition isn’t available for this recipe yet.')}</Muted>}
        <Muted style={{ fontSize: 11 }}>{t('Estimates from typical ingredient values, not medical or diet advice.')}</Muted>

        <View style={s.head}>
          <H3 style={{ flex: 1 }}>{t('Ingredients')}</H3>
          <Stepper value={serv} label={servingsLabel(serv)} onChange={setServ} />
        </View>
        <View style={{ gap: 6 }}>
          {r.i.map(([iid, q]) => <T key={iid}>•  {ingredientLine(iid, q, serv, state.prefs.units)}</T>)}
        </View>

        <H3>{t('Steps')}</H3>
        <View style={{ gap: 10 }}>
          {r.s.map((_, k) => (
            <View key={k} style={s.step}>
              <Text style={s.stepNo}>{k + 1}</Text>
              <View style={{ flex: 1, gap: 2 }}>
                {!!stepTitle(r, k) && <Text style={s.stepTitle}>{stepTitle(r, k)}</Text>}
                <T>{stepText(r, k, serv)}</T>
              </View>
            </View>
          ))}
        </View>
        <ChefTip text={tipOf(r)} />

        <H3>{t('Your rating')}</H3>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} hitSlop={4} accessibilityLabel={tn(n, '{n} star', '{n} stars')} onPress={() => { tap(); track('recipe_rated', { recipe: r.id, stars: n === stars ? 0 : n, from: 'details' }); update(actions.rate(r.id, n === stars ? 0 : n)); }}>
              <Text style={[s.star, n <= stars && { color: C.star }]}>★</Text>
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder={t('Add a note, like “less salt next time”')}
            placeholderTextColor={C.muted}
            style={s.input}
            onSubmitEditing={() => { if (note.trim()) { track('note_added', { recipe: r.id }); update(actions.addNote(r.id, note.trim())); setNote(''); } }}
          />
          <Button title={t('Save')} kind="ghost" onPress={() => { if (note.trim()) { track('note_added', { recipe: r.id }); update(actions.addNote(r.id, note.trim())); setNote(''); } }} />
        </View>
        {rv?.notes.map((n) => (
          <View key={n.at} style={s.note}>
            <T>{n.t}</T>
            <Muted style={{ fontSize: 11 }}>{new Date(n.at).toLocaleDateString(locale())}</Muted>
          </View>
        ))}
      </ScrollView>

      <View style={[s.cta, { paddingBottom: 12 + insets.bottom }]}>
        {entry && entry.s === serv ? (
          <>
            <Button title={t('Remove')} kind="ghost" style={{ flex: 1 }} onPress={() => { track('meal_removed', { recipe: r.id, from: 'details' }); update(actions.removeMeal(r.id)); }} />
            <Button title={t('Cook now')} style={{ flex: 1.6 }} onPress={() => { track('cook_started', { recipe: r.id, from: 'details', in_plan: true }); router.replace(`/cook/${r.id}?s=${serv}`); }} />
          </>
        ) : (
          <>
            <Button title={t('Cook now')} kind="ghost" style={{ flex: 1 }} onPress={() => { track('cook_started', { recipe: r.id, from: 'details', in_plan: !!entry }); router.replace(`/cook/${r.id}?s=${serv}`); }} />
            <Button title={t(entry ? 'Update servings' : 'Add to my meals')} style={{ flex: 1.6 }} onPress={() => { if (!entry && !mealRoom(state, pro) && !need('meals')) return; track(entry ? 'servings_changed' : 'meal_added', { recipe: r.id, from: 'details', servings: serv }); update(actions.addMeal(r.id, serv)); router.back(); }} />
          </>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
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
