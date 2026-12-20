import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState as AppLife, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { track } from '../../lib/analytics';
import { dayTotals, fits, info, listModel, pickForMe, portionOf, recipe, servingsFor, shoppingCount, swapMeal } from '../../lib/logic';
import { FREE_MEALS, mealRoom, PREMIUM_IDEAS, shouldAskPremium, usePro } from '../../lib/premium';
import { actions, useStore } from '../../lib/store';
import { reshuffleRecipes } from '../../lib/shuffle';
import { weekDue } from '../../lib/weekly';
import { Button, H2, Heart, Muted, Photo, Stepper, tap } from '../../ui/kit';
import { TopBar } from '../../ui/Screen';
import { C, F, shadow } from '../../ui/theme';

export default function MyMeals() {
  useFocusEffect(reshuffleRecipes);
  const { state, ready, update } = useStore();
  const { pro, need } = usePro();
  const plan = state.plan.filter((e) => recipe(e.r));
  const items = shoppingCount(plan, state);
  const totals = dayTotals({ ...state, plan });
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
    // Free plan: only as many as still fit (3 meals at a time). Full? Show what Pro adds.
    const n = Math.min(state.pickN, mealRoom(state, pro));
    if (n === 0) { need('meals'); return; }
    const next = pickForMe(state, n);
    const added = next.length - state.plan.length;
    track('pick_for_me_used', { count: n, meals_before: state.plan.length, meals_after: next.length });
    update(actions.setPlan(next));
    setNote(
      added >= state.pickN ? ''
        : added === n && !pro ? `The free plan holds ${FREE_MEALS} meals at a time.`
        : added === 0 ? 'No more meals fit your preferences. Loosen them in Settings to see more.'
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
  const [undoFor, setUndo] = useState<{ t: string; prev: typeof state; plan: typeof state.plan } | null>(null);
  // Only while the plan is exactly what Clear / New set made: any other change hides it.
  const undo = undoFor && undoFor.plan === state.plan ? undoFor : null;
  useEffect(() => {
    if (!undoFor) return;
    const id = setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(id);
  }, [undoFor]);
  useFocusEffect(useCallback(() => () => setUndo(null), [setUndo]));
  // Favourites that fit the person's preferences, for "Pick from my favourites".
  const favPool = state.favs.filter((id) => { const r = recipe(id); return r && fits(r, state.prefs); });
  const renew = (how: 'pick' | 'favs' | 'choose' | 'clear') => {
    tap();
    track(how === 'clear' ? 'plan_cleared' : 'new_set_started', { how, meals: plan.length, cooked: plan.filter((e) => e.cooked).length });
    const n = Math.min(state.pickN, mealRoom({ ...state, plan: [] }, pro));
    const fresh = how === 'pick' ? pickForMe({ ...state, plan: [] }, n, Math.random, plan.map((e) => e.r))
      : how === 'favs' ? [...favPool].sort(() => Math.random() - 0.5).slice(0, n).map((r) => ({ r, s: state.hh }))
      : [];
    swapped.current = {};
    setUndo({ t: how === 'pick' || how === 'favs' ? 'New meals picked. Old ones are in Past meals.' : 'Meals cleared. They’re in Past meals.', prev: state, plan: fresh });
    update(actions.newSet(fresh));
    setRenewOpen(false);
    setNote('');
    if (how === 'choose') router.navigate('/recipes?cat=all');
  };
  // "Plan my week": the first time the app is opened after Sunday starts, meals not cooked
  // yet stay, cooked ones go to Past meals, and new picks fill the list up to the set number.
  useFocusEffect(useCallback(() => {
    const run = () => {
      // Plan my week is part of Pro; if Pro has ended it simply stops (nothing is removed).
      if (!ready || !pro || !weekDue(state.week)) return;
      const n = state.week!.n;
      const keep = state.plan.filter((e) => !e.cooked);
      const cooked = state.plan.filter((e) => e.cooked).map((e) => e.r);
      const fresh = keep.length < n ? pickForMe({ ...state, plan: keep }, n - keep.length, Math.random, cooked) : keep;
      const added = fresh.length - keep.length;
      track('week_planned', { kept: keep.length, added, cooked: cooked.length });
      if (added || cooked.length) {
        swapped.current = {};
        setUndo({
          t: added ? `Your week is planned: ${added} new ${added === 1 ? 'meal' : 'meals'}.${cooked.length ? ' Cooked ones are in Past meals.' : ''}` : 'New week! Cooked meals are in Past meals.',
          prev: state, plan: fresh,
        });
      }
      update(actions.weekly(fresh));
    };
    run();
    const sub = AppLife.addEventListener('change', (st) => { if (st === 'active') run(); });
    return () => sub.remove();
  }, [ready, pro, state, update, setUndo]));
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
            {plan.length > 0 && <Text style={s.forPeople}>{forPeople}{macros.length && !totals ? ` · about ${avg('kcal')} kcal, ${avg('prot')}g protein each` : ''}</Text>}
          </View>
        </View>

        {/* Advanced: one slim line with an average day against the targets. Only when Daily targets is on. */}
        {!!totals && (
          <Pressable accessibilityRole="button" accessibilityLabel={`A day: ${totals.day.kcal} calories, ${totals.day.prot} grams protein. ${totals.status}. Open details`}
            onPress={() => { tap(); track('totals_opened', { ok: totals.ok }); router.push('/totals'); }}
            style={({ pressed }) => [s.totals, pressed && { opacity: 0.7 }]}>
            <Ionicons name="locate" size={16} color={C.leaf} />
            <Text style={s.totalsText} numberOfLines={1}>A day: <Text style={s.totalsBold}>{totals.day.kcal.toLocaleString()}</Text> kcal · <Text style={s.totalsBold}>{totals.day.prot}g</Text> protein</Text>
            <Text style={[s.totalsStatus, !totals.ok && { color: C.muted }]} numberOfLines={1}>{totals.ok ? '✓ On target' : totals.status}</Text>
            <Ionicons name="chevron-forward" size={16} color={C.muted} />
          </Pressable>
        )}

        <Steps />

        {!!undo && (
          <View style={s.undo}>
            <Text style={s.undoText}>{undo.t}</Text>
            <Pressable hitSlop={8} accessibilityRole="button" onPress={undoRenew}><Text style={s.undoBtn}>Undo</Text></Pressable>
            <Pressable hitSlop={8} accessibilityLabel="Dismiss" onPress={() => setUndo(null)}><Ionicons name="close" size={18} color={C.muted} /></Pressable>
          </View>
        )}

        {plan.length > 0 && !showRenew && (
          <View style={s.tools}>
            <Tool icon="add" label="Add" onPress={() => { tap(); if (mealRoom(state, pro) > 0 || need('meals')) router.navigate('/recipes?cat=all'); }} />
            <Tool icon="shuffle" label="Pick for me" onPress={pick} />
            <Tool icon="refresh" label="New set" onPress={() => { tap(); setUndo(null); setRenewOpen(true); }} />
            <Tool icon="trash-outline" label="Clear all" onPress={() => renew('clear')} muted />
          </View>
        )}

        {showRenew && (
          <View style={s.renew}>
            <Text style={s.emptyTitle}>{allCooked ? 'All cooked! Ready for new meals?' : 'Start a new set of meals?'}</Text>
            <Muted>Your current meals move to Past meals.</Muted>
            <View style={s.pickRow}>
              <Button title={`Pick ${Math.min(state.pickN, mealRoom({ ...state, plan: [] }, pro))} new meals for me`} style={{ flex: 1 }} onPress={() => renew('pick')} />
              <PickCount />
            </View>
            {favPool.length > 0 && <Button title={`♥  Pick from my favourites (${favPool.length})`} kind="ghost" onPress={() => renew('favs')} />}
            <Button title="I’ll choose them myself" kind="ghost" onPress={() => renew('choose')} />
            <Button title="Just clear them" kind="ghost" onPress={() => renew('clear')} />
            {!allCooked && <Button title="Keep my meals" kind="link" onPress={() => setRenewOpen(false)} />}
            {!state.week?.on && <Button title="Do this every week for me" kind="link" onPress={() => { tap(); if (need('week')) router.push('/preferences'); }} />}
          </View>
        )}

        {!plan.length && (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>No meals yet</Text>
            <Muted>Add a few meals and we’ll make one grocery list for all of them.</Muted>
            <Button title="Add meals" big onPress={() => router.navigate('/recipes?cat=all')} />
            <View style={s.pickRow}>
              <Button title={`Pick ${Math.min(state.pickN, mealRoom(state, pro))} for me`} kind="ghost" style={{ flex: 1 }} onPress={pick} />
              <PickCount />
            </View>
          </View>
        )}

        {[...plan].sort((a, b) => Number(!!a.cooked) - Number(!!b.cooked)).map((e) => {
          const r = recipe(e.r)!;
          const m = info(r).macro;
          const portion = portionOf(state, r);
          const open = () => router.push(`/recipe/${r.id}`);
          return (
            <View key={e.r} style={[s.slot, e.cooked && { opacity: 0.7 }]}>
              <Pressable onPress={open} accessibilityLabel={`Open ${r.n}`}>
                <Photo r={r} style={s.thumb} />
              </Pressable>
              <View style={s.body}>
                <View style={s.top}>
                  <Pressable style={{ flex: 1 }} onPress={open}>
                    <Text style={s.name} numberOfLines={3}>{r.n}</Text>
                  </Pressable>
                  <Pressable hitSlop={10} accessibilityLabel={`Remove ${r.n}`} onPress={() => { tap(); track('meal_removed', { recipe: r.id, from: 'my_meals' }); update(actions.removeMeal(r.id)); }}>
                    <Ionicons name="close" size={20} color={C.muted} />
                  </Pressable>
                </View>
                {/* Time and calories, with a clear way straight into cooking. */}
                <View style={s.mid}>
                  <Muted style={{ flex: 1 }} numberOfLines={1}>{e.cooked ? '✓ Cooked' : `${r.t} min${m ? ` · ${m.kcal} kcal` : ''}`}</Muted>
                  <Pressable
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`${e.cooked ? 'Cook again' : 'Cook'} ${r.n}`}
                    onPress={() => { tap(); track('cook_started', { recipe: r.id, from: 'my_meals', in_plan: true }); router.push(`/cook/${r.id}?s=${servingsFor(state, e)}`); }}
                    style={({ pressed }) => [s.cook, e.cooked && s.cookSoft, pressed && { opacity: 0.7 }]}
                  >
                    <Ionicons name="play" size={16} color={e.cooked ? C.leaf : C.leafInk} />
                    <Text style={[s.cookText, e.cooked && { color: C.leaf }]}>{e.cooked ? 'Cook again' : 'Cook'}</Text>
                  </Pressable>
                </View>
                {portion !== 1 && !e.cooked && <Text style={s.portion}>Your portion ×{portion}</Text>}
                <View style={s.bottom}>
                  <Stepper value={e.s} label={String(e.s)} compact onChange={(v) => update(actions.setServings(r.id, v))} />
                  <View style={{ flex: 1 }} />
                  <Heart id={r.id} from="my_meals" size={22} style={{ padding: 4 }} />
                  {!e.cooked && (
                    <Pressable hitSlop={6} accessibilityRole="button" accessibilityLabel={`Swap ${r.n} for another meal`} onPress={() => swap(r.id)} style={({ pressed }) => [s.swap, pressed && { opacity: 0.6 }]}>
                      <Ionicons name="swap-horizontal" size={16} color={C.leaf} />
                      <Text style={s.swapText}>Swap</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            </View>
          );
        })}

        {plan.length > 0 && <Button title={`See grocery list (${items} items)`} big onPress={() => router.navigate('/list')} />}

        {!!note && <Muted style={{ textAlign: 'center', color: C.ink }}>{note}</Muted>}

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

/** One of the four equal buttons above the meals. */
function Tool({ icon, label, onPress, muted }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; muted?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.tool, pressed && { opacity: 0.7 }]}>
      <Ionicons name={icon} size={20} color={muted ? C.muted : C.leaf} />
      <Text style={s.toolText}>{label}</Text>
    </Pressable>
  );
}

/**
 * Where you are: Choose → Shop → Cook. One slim row; each step is a shortcut.
 * A step is done when: meals are chosen / nothing left to buy / every meal is cooked.
 */
function Steps() {
  const { state } = useStore();
  const plan = state.plan.filter((e) => recipe(e.r));
  const toGet = plan.length ? listModel(state).toGet : 0;
  const cooked = plan.filter((e) => e.cooked).length;
  const next = plan.find((e) => !e.cooked);
  const steps: { key: string; label: string; sub: string; done: boolean; go: () => void }[] = [
    { key: 'choose', label: 'Choose', sub: plan.length ? `${plan.length} ${plan.length === 1 ? 'meal' : 'meals'}` : 'Pick meals', done: plan.length > 0, go: () => router.navigate('/recipes?cat=all') },
    { key: 'shop', label: 'Shop', sub: !plan.length ? 'Grocery list' : toGet ? `${toGet} to buy` : 'All bought', done: plan.length > 0 && toGet === 0, go: () => router.navigate('/list') },
    { key: 'cook', label: 'Cook', sub: plan.length ? `${cooked} of ${plan.length} cooked` : 'Step by step', done: plan.length > 0 && cooked === plan.length, go: () => (next ? router.push(`/cook/${next.r}?s=${servingsFor(state, next)}`) : router.navigate('/recipes?cat=all')) },
  ];
  const current = steps.findIndex((x) => !x.done);
  return (
    <View style={s.steps} accessibilityRole="summary">
      {steps.map((x, i) => {
        const now = i === current;
        return (
          <View key={x.key} style={s.stepWrap}>
            {i > 0 && <View style={[s.stepLine, (x.done || now) && { backgroundColor: C.leaf }]} />}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${x.label}: ${x.sub}${x.done ? ', done' : now ? ', next step' : ''}`}
              onPress={() => { tap(); track('step_tapped', { step: x.key, done: x.done }); x.go(); }}
              style={({ pressed }) => [s.step, pressed && { opacity: 0.6 }]}
            >
              <View style={[s.dot, x.done && s.dotDone, now && s.dotNow]}>
                {x.done ? <Ionicons name="checkmark" size={14} color={C.leafInk} /> : <Text style={[s.dotNum, now && { color: C.leaf }]}>{i + 1}</Text>}
              </View>
              <Text style={[s.stepLabel, (x.done || now) && { color: C.ink }]}>{x.label}</Text>
              <Text style={s.stepSub} numberOfLines={1}>{x.sub}</Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

/** How many meals "Pick for me" adds. */
function PickCount() {
  const { state, update } = useStore();
  const { pro } = usePro();
  const max = pro ? 7 : FREE_MEALS;
  return <Stepper value={Math.min(state.pickN, max)} label={String(Math.min(state.pickN, max))} min={1} max={max} compact onChange={(v) => update((st) => ({ ...st, pickN: v }))} />;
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
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tools: { flexDirection: 'row', gap: 8 },
  tool: { flex: 1, alignItems: 'center', gap: 3, backgroundColor: C.surface, borderRadius: 12, paddingVertical: 10, ...shadow },
  toolText: { fontFamily: F.semibold, fontSize: 12, color: C.ink },
  undo: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14, ...shadow },
  undoText: { flex: 1, fontFamily: F.body, fontSize: 14, color: C.ink },
  undoBtn: { fontFamily: F.semibold, fontSize: 15, color: C.leaf },
  renew: { gap: 10, padding: 14, backgroundColor: C.leafSoft, borderRadius: 14 },
  slot: { flexDirection: 'row', gap: 12, backgroundColor: C.surface, borderRadius: 14, padding: 10, ...shadow },
  body: { flex: 1, gap: 8, justifyContent: 'space-between' },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  thumb: { width: 104, height: 104, borderRadius: 10 },
  name: { fontFamily: F.display, fontSize: 16, lineHeight: 20, color: C.ink },
  steps: { flexDirection: 'row', backgroundColor: C.surface, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 4, ...shadow },
  stepWrap: { flex: 1, flexDirection: 'row', alignItems: 'flex-start' },
  stepLine: { position: 'absolute', left: '-50%', right: '50%', marginLeft: 18, marginRight: 18, top: 11, height: 2, borderRadius: 1, backgroundColor: C.line },
  step: { flex: 1, alignItems: 'center', gap: 2 },
  dot: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: C.line, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  dotDone: { backgroundColor: C.leaf, borderColor: C.leaf },
  dotNow: { borderColor: C.leaf },
  dotNum: { fontFamily: F.semibold, fontSize: 12, color: C.muted },
  stepLabel: { fontFamily: F.semibold, fontSize: 14, color: C.muted },
  stepSub: { fontFamily: F.body, fontSize: 12, color: C.muted },
  mid: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  // Solid green and roomy: the main thing to tap on a meal. Soft once it's been cooked.
  cook: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.leaf, borderRadius: 99, paddingVertical: 9, paddingHorizontal: 18, minHeight: 40 },
  cookSoft: { backgroundColor: C.leafSoft },
  cookText: { fontFamily: F.semibold, fontSize: 16, color: C.leafInk },
  swap: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 4 },
  swapText: { fontFamily: F.semibold, fontSize: 14, color: C.leaf },
  totals: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.leafSoft, borderRadius: 12, paddingVertical: 9, paddingHorizontal: 12 },
  totalsText: { flexShrink: 1, fontFamily: F.medium, fontSize: 13.5, color: C.ink },
  totalsBold: { fontFamily: F.semibold },
  totalsStatus: { marginLeft: 'auto', fontFamily: F.semibold, fontSize: 13, color: C.leaf },
  portion: { alignSelf: 'flex-start', fontFamily: F.semibold, fontSize: 12, color: C.leaf, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, borderRadius: 99, paddingVertical: 2, paddingHorizontal: 8, overflow: 'hidden', marginTop: -2 },
  forPeople: { fontFamily: F.body, fontSize: 13, color: C.muted },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 8 },
});
