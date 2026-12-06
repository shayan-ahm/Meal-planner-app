import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { track } from '../../lib/analytics';
import { info, pickForMe, recipe, shoppingCount, swapMeal } from '../../lib/logic';
import { PREMIUM_IDEAS, shouldAskPremium } from '../../lib/premium';
import { actions, useStore } from '../../lib/store';
import { reshuffleRecipes } from '../../lib/shuffle';
import { Button, H2, Muted, Photo, Stepper, servingsLabel, tap } from '../../ui/kit';
import { TopBar } from '../../ui/Screen';
import { C, F, shadow } from '../../ui/theme';

export default function MyMeals() {
  useFocusEffect(reshuffleRecipes);
  const { state, update } = useStore();
  const plan = state.plan.filter((e) => recipe(e.r));
  const items = shoppingCount(plan);
  const macros = plan.map((e) => info(recipe(e.r)!).macro).filter(Boolean) as { kcal: number; prot: number }[];
  // First launch: show the short guide once.
  useEffect(() => { if (!state.intro) router.push('/welcome'); }, [state.intro]);
  // A short note under the buttons when picking or swapping couldn't find enough meals.
  // Kept with the preferences it was about, so it disappears once they change.
  const [noteFor, setNoteFor] = useState<{ t: string; prefs: typeof state.prefs } | null>(null);
  const note = noteFor && noteFor.prefs === state.prefs ? noteFor.t : '';
  const setNote = (t: string) => setNoteFor(t ? { t, prefs: state.prefs } : null);
  const pick = () => {
    tap();
    const next = pickForMe(state, state.pickN);
    const added = next.length - state.plan.length;
    track('pick_for_me_used', { count: state.pickN, meals_before: state.plan.length, meals_after: next.length });
    update(actions.setPlan(next));
    setNote(
      added >= state.pickN ? ''
        : added === 0 ? 'No more meals fit your preferences. Loosen them in Preferences to see more.'
        : `Only ${added} more ${added === 1 ? 'meal fits' : 'meals fit'} your preferences, so we added ${added === 1 ? 'that one' : 'those'}.`,
    );
  };
  // Meals already swapped away from each slot, so tapping Swap again keeps giving new ideas.
  const swapped = useRef<Record<string, string[]>>({});
  const swap = (id: string) => {
    tap();
    const skip = swapped.current[id] || [];
    let next = swapMeal(state, id, skip);
    let seen = [...skip, id];
    // Seen every option once? Start the cycle again rather than getting stuck.
    if (!next && skip.length) { next = swapMeal(state, id, []); seen = [id]; }
    if (!next) { setNote('No other meals fit your preferences to swap in.'); return; }
    const newId = next.find((e, k) => e.r !== state.plan[k]?.r)?.r;
    if (newId) swapped.current[newId] = seen;
    track('meal_swapped', { from: id, to: newId });
    setNote('');
    update(actions.setPlan(next));
  };
  // Small note: how many people the meals are for (servings can differ per meal).
  const serv = plan.map((e) => e.s);
  const lo = Math.min(...serv), hi = Math.max(...serv);
  const forPeople = lo === hi ? `For ${lo} ${lo === 1 ? 'person' : 'people'}` : `For ${lo}–${hi} people`;
  const avg = (k: 'kcal' | 'prot') => Math.round(macros.reduce((a, m) => a + m[k], 0) / Math.max(1, macros.length));

  const savePlan = () => {
    const suggested = `Plan for ${new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    if (Platform.OS !== 'ios') {
      // Android has no text prompt built in, so save with a dated name.
      update(actions.savePlan(suggested));
      track('plan_saved', { meals: plan.length });
      Alert.alert('Plan saved', `Saved as "${suggested}".`);
      return;
    }
    Alert.prompt(
      'Save this plan',
      'Give it a name so you can reuse it another week.',
      (name) => { if (name?.trim()) { update(actions.savePlan(name.trim())); track('plan_saved', { meals: plan.length }); } },
      'plain-text',
      suggested,
    );
  };

  // Starting over: one tap for a fresh set. The old meals go to Past meals, nothing is lost.
  const allCooked = plan.length > 0 && plan.every((e) => e.cooked);
  const [renewOpen, setRenewOpen] = useState(false);
  const showRenew = allCooked || renewOpen;
  // Right after starting over, a bar at the top offers Undo, in case it was a slip.
  const [undo, setUndo] = useState<{ t: string; prev: typeof state } | null>(null);
  const renew = (how: 'pick' | 'choose' | 'clear') => {
    tap();
    track(how === 'clear' ? 'plan_cleared' : 'new_set_started', { how, meals: plan.length, cooked: plan.filter((e) => e.cooked).length });
    const fresh = how === 'pick' ? pickForMe({ ...state, plan: [] }, state.pickN, Math.random, plan.map((e) => e.r)) : [];
    swapped.current = {};
    setUndo({ t: how === 'pick' ? 'New meals picked. Old ones are in Past meals.' : 'Meals cleared. They’re in Past meals.', prev: state });
    update(actions.newSet(fresh));
    setRenewOpen(false);
    setNote('');
    if (how === 'choose') router.navigate('/recipes');
  };
  const undoRenew = () => {
    if (!undo) return;
    tap();
    const p = undo.prev;
    update((st) => ({ ...st, plan: p.plan, checks: p.checks, extras: p.extras, past: p.past }));
    setUndo(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <TopBar />
      <ScrollView contentContainerStyle={s.main}>
        <View style={s.head}>
          <View style={{ flex: 1, gap: 2 }}>
            <H2>{plan.length ? `My meals (${plan.length})` : 'My meals'}</H2>
            {plan.length > 0 && <Text style={s.forPeople}>{forPeople}</Text>}
          </View>
        </View>

        {!!undo && (
          <View style={s.undo}>
            <Text style={s.undoText}>{undo.t}</Text>
            <Pressable hitSlop={8} accessibilityRole="button" onPress={undoRenew}><Text style={s.undoBtn}>Undo</Text></Pressable>
            <Pressable hitSlop={8} accessibilityLabel="Dismiss" onPress={() => setUndo(null)}><Ionicons name="close" size={18} color={C.muted} /></Pressable>
          </View>
        )}

        {plan.length > 0 && !showRenew && (
          <View style={s.actions}>
            <Pressable accessibilityRole="button" accessibilityLabel="Start a new set of meals" onPress={() => { tap(); setUndo(null); setRenewOpen(true); }} style={({ pressed }) => [s.newSet, pressed && { opacity: 0.8 }]}>
              <Ionicons name="refresh" size={18} color={C.leafInk} />
              <Text style={s.newSetText}>New set</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Clear all meals" onPress={() => renew('clear')} style={({ pressed }) => [s.clear, pressed && { opacity: 0.7 }]}>
              <Ionicons name="trash-outline" size={18} color={C.ink} />
              <Text style={s.clearText}>Clear all</Text>
            </Pressable>
          </View>
        )}

        {showRenew && (
          <View style={s.renew}>
            <Text style={s.emptyTitle}>{allCooked ? 'All cooked! Ready for new meals?' : 'Start a new set of meals?'}</Text>
            <Muted>Your current meals move to Past meals.</Muted>
            <Button title={`Pick ${state.pickN} new meals for me`} big onPress={() => renew('pick')} />
            <Button title="I’ll choose them myself" kind="ghost" onPress={() => renew('choose')} />
            <Button title="Just clear them" kind="ghost" onPress={() => renew('clear')} />
            {!allCooked && <Button title="Keep my meals" kind="link" onPress={() => setRenewOpen(false)} />}
          </View>
        )}

        {!plan.length && (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>No meals yet</Text>
            <Muted>Add a few meals and we’ll make one grocery list for all of them.</Muted>
          </View>
        )}

        {plan.map((e) => {
          const r = recipe(e.r)!;
          const m = info(r).macro;
          return (
            <View key={e.r} style={s.slot}>
              <View style={s.row}>
                <Pressable onPress={() => router.push(`/recipe/${r.id}`)} accessibilityLabel={`Open ${r.n}`}>
                  <Photo r={r} style={[s.thumb, e.cooked && { opacity: 0.6 }]} />
                </Pressable>
                <Pressable style={{ flex: 1 }} onPress={() => router.push(`/recipe/${r.id}`)}>
                  <Text style={[s.name, e.cooked && { color: C.muted }]}>{r.n}</Text>
                  <Muted>{e.cooked ? '✓ Cooked' : `${r.t} min${m ? ` · ${m.kcal} kcal` : ''}`}</Muted>
                </Pressable>
                {!e.cooked && (
                  <Pressable hitSlop={8} accessibilityRole="button" accessibilityLabel={`Swap ${r.n} for another meal`} onPress={() => swap(r.id)} style={({ pressed }) => [s.swap, pressed && { opacity: 0.6 }]}>
                    <Ionicons name="swap-horizontal" size={18} color={C.leaf} />
                    <Text style={s.swapText}>Swap</Text>
                  </Pressable>
                )}
                <Pressable hitSlop={10} accessibilityLabel={`Remove ${r.n}`} onPress={() => { tap(); track('meal_removed', { recipe: r.id, from: 'my_meals' }); update(actions.removeMeal(r.id)); }}>
                  <Text style={s.x}>×</Text>
                </Pressable>
              </View>
              <View style={s.row}>
                <Pressable
                  accessibilityRole="button"
                  style={({ pressed }) => [s.cook, e.cooked && s.cookDone, pressed && { opacity: 0.85 }]}
                  onPress={() => { tap(); track('cook_started', { recipe: r.id, from: 'my_meals', again: !!e.cooked }); router.push(`/cook/${r.id}`); }}
                >
                  <Ionicons name="flame" size={16} color={e.cooked ? C.leaf : C.leafInk} />
                  <Text style={[s.cookText, e.cooked && { color: C.leaf }]}>{e.cooked ? 'Cook again' : 'Start cooking'}</Text>
                </Pressable>
                <View style={{ flex: 1 }} />
                <Stepper value={e.s} label={servingsLabel(e.s)} onChange={(v) => update(actions.setServings(r.id, v))} />
              </View>
            </View>
          );
        })}

        {plan.length > 0 && <Button title={`See grocery list (${items} items)`} big onPress={() => router.navigate('/list')} />}

        {/* Adding meals: one clear green button, with "pick for me" as a quieter option. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add meals"
          onPress={() => { tap(); router.navigate('/recipes'); }}
          style={({ pressed }) => [s.addBtn, plan.length > 0 && s.addBtnSoft, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="add" size={22} color={plan.length ? C.leaf : C.leafInk} />
          <Text style={[s.addBtnText, plan.length > 0 && { color: C.leaf }]}>{plan.length ? 'Add more meals' : 'Add meals'}</Text>
        </Pressable>
        <View style={s.pickRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Pick ${state.pickN} meals for me`}
            onPress={pick}
            style={({ pressed }) => [s.pickBtn, pressed && { opacity: 0.7 }]}
          >
            <Ionicons name="shuffle" size={18} color={C.leaf} />
            <Text style={s.pickBtnText}>{plan.length ? 'Pick more for me' : 'Pick for me'}</Text>
          </Pressable>
          <Stepper value={state.pickN} label={String(state.pickN)} min={1} max={7} compact onChange={(v) => update((st) => ({ ...st, pickN: v }))} />
        </View>
        {!!note && <Muted style={{ textAlign: 'center', color: C.ink }}>{note}</Muted>}
        {macros.length > 0 && <Muted style={{ textAlign: 'center' }}>Average per serving: {avg('kcal')} kcal · {avg('prot')}g protein</Muted>}

        <ShapeMealset />

        <View style={s.links}>
          {state.favs.length > 0 && <Button title={`♥ My favourites (${state.favs.length})`} kind="link" onPress={() => router.navigate('/recipes?cat=fav')} />}
          {plan.length > 0 && <Button title="Save this plan" kind="link" onPress={savePlan} />}
          {state.saved.length > 0 && <Button title={`Saved plans (${state.saved.length})`} kind="link" onPress={() => router.push('/saved')} />}
          {(state.past?.length || 0) > 0 && <Button title="Past meals" kind="link" onPress={() => router.push('/past')} />}
        </View>
      </ScrollView>
    </View>
  );
}

/**
 * Asked once, after someone has cooked a couple of meals: which extra would they use most?
 * Answers go to analytics so we know what a future Premium should include. No prices, nothing locked.
 */
function ShapeMealset() {
  const { state, update } = useStore();
  const [thanks, setThanks] = useState(false);
  const ask = shouldAskPremium(state);
  // Remember whether we showed it, so "seen but ignored" can be told apart from "never asked".
  useEffect(() => { if (ask) track('premium_question_shown', { meals_cooked_total: state.cooks || 0 }); }, [ask, state.cooks]);
  if (thanks) return <View style={s.shape}><Muted style={{ textAlign: 'center' }}>Thanks! That helps us decide what to build next.</Muted></View>;
  if (!ask) return null;
  const answer = (key: string) => {
    track('premium_interest', { choice: key, meals_cooked_total: state.cooks || 0 });
    update((st) => ({ ...st, premiumAsk: key }));
    setThanks(key !== 'no');
  };
  return (
    <View style={s.shape}>
      <Text style={s.emptyTitle}>Help shape Mealset</Text>
      <Muted>We’re thinking about a few extras. Which one would you use most?</Muted>
      <View style={{ gap: 6 }}>
        {PREMIUM_IDEAS.map((x) => <Button key={x.key} title={x.label} kind="ghost" onPress={() => answer(x.key)} />)}
      </View>
      <Button title="None of these" kind="link" onPress={() => answer('no')} />
    </View>
  );
}

const s = StyleSheet.create({
  shape: { gap: 8, padding: 14, backgroundColor: C.surface, borderRadius: 14, marginTop: 4 },
  main: { padding: 16, gap: 12, paddingBottom: 40 },
  empty: { gap: 12, padding: 16, backgroundColor: C.surface, borderRadius: 14 },
  emptyTitle: { fontFamily: F.display, fontSize: 17, color: C.ink },
  pickRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pickBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingVertical: 11, paddingHorizontal: 12 },
  pickBtnText: { fontFamily: F.semibold, fontSize: 15, color: C.leaf },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: C.leaf, borderRadius: 12, paddingVertical: 14 },
  addBtnSoft: { backgroundColor: C.leafSoft },
  addBtnText: { fontFamily: F.semibold, fontSize: 16, color: C.leafInk },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  actions: { flexDirection: 'row', gap: 10 },
  newSet: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: C.leaf, borderRadius: 12, paddingVertical: 12 },
  newSetText: { fontFamily: F.semibold, fontSize: 16, color: C.leafInk },
  clear: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingVertical: 12 },
  clearText: { fontFamily: F.semibold, fontSize: 16, color: C.ink },
  undo: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14, ...shadow },
  undoText: { flex: 1, fontFamily: F.body, fontSize: 14, color: C.ink },
  undoBtn: { fontFamily: F.semibold, fontSize: 15, color: C.leaf },
  renew: { gap: 10, padding: 14, backgroundColor: C.leafSoft, borderRadius: 14 },
  slot: { backgroundColor: C.surface, borderRadius: 14, padding: 12, gap: 10, ...shadow },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumb: { width: 112, height: 112, borderRadius: 12 },
  name: { fontFamily: F.display, fontSize: 17, lineHeight: 21, color: C.ink },
  swap: { alignItems: 'center', paddingHorizontal: 4 },
  swapText: { fontFamily: F.semibold, fontSize: 11, color: C.leaf },
  x: { fontSize: 24, color: C.muted, paddingHorizontal: 4 },
  cook: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.leaf, borderRadius: 99, paddingVertical: 9, paddingHorizontal: 16 },
  cookDone: { backgroundColor: C.leafSoft },
  cookText: { fontFamily: F.semibold, fontSize: 15, color: C.leafInk },
  forPeople: { fontFamily: F.body, fontSize: 13, color: C.muted },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 8 },
});
