import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState as AppLife, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { track } from '../../lib/analytics';
import { fits, info, listModel, recipe, rName, shoppingCount, timeText } from '../../lib/logic';
import { pickForMe, swapMeal } from '../../lib/pick';
import { FREE_MEALS, mealRoom, PREMIUM_IDEAS, shouldAskPremium, usePro } from '../../lib/premium';
import { boxPlan, canPrep, MAX_PREP_MEALS, planMinutes, prepPlan, together } from '../../lib/prepPlan';
import { actions, fit, useStore } from '../../lib/store';
import { reshuffleRecipes } from '../../lib/shuffle';
import type { PlanEntry } from '../../lib/types';
import { weekDue } from '../../lib/weekly';
import { Button, H2, Heart, Muted, Photo, Stepper, tap } from '../../ui/kit';
import { PREP_TRACKS } from '../../data/prepTracks';
import { BoxesCard, keepsText, openPrep, PrepCard, resumes } from '../../ui/PrepKit';
import { TopBar } from '../../ui/Screen';
import { C, F, RTL, shadow } from '../../ui/theme';
import { locale, t, tn } from '../../i18n';

export default function MyMeals() {
  useFocusEffect(reshuffleRecipes);
  const { state, ready, update } = useStore();
  const { pro, need } = usePro();
  const plan = state.plan.filter((e) => recipe(e.r));
  const items = shoppingCount(plan);
  // Meal prep: the dinners that get cooked in one go. Empty while the switch is off.
  const prepOn = !!state.prep?.on;
  const days = state.prep?.days || 4;
  const mine = prepOn ? together(plan) : [];
  const boxes = mine.reduce((a, e) => a + e.s, 0);
  /** Dinners a session needs: 2, or 3 for a lot of boxes. */
  const prepMeals = state.hh * days > 12 ? MAX_PREP_MEALS : 2;
  /** Boxes the days add up to: in twos, and at least 2 of each dinner. */
  const wanted = Math.max(Math.ceil((state.hh * days) / 2), mine.length || prepMeals) * 2;
  /** Meal prep is on, but none of the chosen meals can be cooked together. */
  const noneFit = prepOn && !mine.length && plan.some((e) => !e.cooked);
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
    const want = prepOn ? prepMeals - mine.length : state.pickN;
    const n = Math.min(want, mealRoom(state, pro));
    if (want <= 0) { setNote(t('You have enough meals for one session. Tap Swap to change one.')); return; }
    if (n === 0) { need('meals'); return; }
    const next = pickForMe(state, n);
    const added = next.length - state.plan.length;
    track('pick_for_me_used', { count: n, meals_before: state.plan.length, meals_after: next.length });
    update(actions.setPlan(next));
    setNote(
      added >= want ? ''
        : added === n && !pro ? t('The free plan holds {n} meals at a time.', { n: FREE_MEALS })
        : added === 0 ? t('No more meals fit your preferences. Loosen them in Settings to see more.')
        : tn(added, 'Only {n} more meal fits your preferences, so we added that one.', 'Only {n} more meals fit your preferences, so we added those.'),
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
    if (!next) { setNote(t('No other meals fit your preferences to swap in.')); return; }
    const newId = next.find((e, k) => e.r !== state.plan[k]?.r)?.r;
    if (newId) swapped.current[newId] = seen;
    track('meal_swapped', { from: id, to: newId });
    setNote('');
    update(actions.setPlan(next));
  };
  // Small note: how many people the meals are for (servings can differ per meal).
  const serv = plan.map((e) => e.s);
  const lo = Math.min(...serv), hi = Math.max(...serv);
  const forPeople = lo === hi ? tn(lo, 'For {n} person', 'For {n} people') : t('For {lo}–{hi} people', { lo, hi });
  const avg = (k: 'kcal' | 'prot') => Math.round(macros.reduce((a, m) => a + m[k], 0) / Math.max(1, macros.length));

  const savePlan = () => {
    const suggested = t('Plan for {date}', { date: new Date().toLocaleDateString(locale(), { month: 'short', day: 'numeric' }) });
    if (Platform.OS !== 'ios') {
      // Android has no text prompt built in, so save with a dated name.
      update(actions.savePlan(suggested));
      track('plan_saved', { meals: plan.length });
      Alert.alert(t('Plan saved'), t('Saved as “{name}”.', { name: suggested }));
      return;
    }
    Alert.prompt(
      t('Save this plan'),
      t('Give it a name so you can reuse it another week.'),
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
    const n = Math.min(prepOn ? prepMeals : state.pickN, mealRoom({ ...state, plan: [] }, pro));
    const picked = how === 'pick' ? pickForMe({ ...state, plan: [] }, n, Math.random, plan.map((e) => e.r))
      : how === 'favs' ? [...favPool].sort(() => Math.random() - 0.5).slice(0, n).map((r) => ({ r, s: state.hh }))
      : [];
    const fresh = fit({ ...state, plan: picked }).plan;
    swapped.current = {};
    setUndo({ t: how === 'pick' || how === 'favs' ? t('New meals picked. Old ones are in Past meals.') : t('Meals cleared. They’re in Past meals.'), prev: state, plan: fresh });
    update(actions.newSet(fresh));
    setRenewOpen(false);
    setNote('');
    if (how === 'choose') router.navigate('/recipes?cat=all');
  };
  // Meal prep, but nothing chosen can be cooked together: swaps in dinners that can.
  const swapToPrep = () => {
    tap();
    const cooked = state.plan.filter((e) => e.cooked);
    const next = pickForMe({ ...state, plan: cooked }, Math.min(prepMeals, mealRoom({ ...state, plan: cooked }, pro)));
    if (!next.some((e) => !e.cooked && canPrep(e.r))) { setNote(t('No meal prep dinners fit your preferences. Loosen them in Settings to see more.')); return; }
    const after = actions.swapToPrep(next.filter((e) => e.cooked || canPrep(e.r)))(state);
    track('prep_swapped_in', { meals: plan.length });
    swapped.current = {};
    setNote('');
    setUndo({ t: t('Meal prep dinners swapped in.'), prev: state, plan: after.plan });
    update((st) => ({ ...st, plan: after.plan, prep: after.prep }));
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
      const fresh = fit({ ...state, plan: keep.length < n ? pickForMe({ ...state, plan: keep }, n - keep.length, Math.random, cooked) : keep }).plan;
      const added = fresh.length - keep.length;
      track('week_planned', { kept: keep.length, added, cooked: cooked.length });
      if (added || cooked.length) {
        swapped.current = {};
        setUndo({
          t: added ? tn(added, 'Your week is planned: {n} new meal.', 'Your week is planned: {n} new meals.') + (cooked.length ? ' ' + t('Cooked ones are in Past meals.') : '') : t('New week! Cooked meals are in Past meals.'),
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
            <H2>{plan.length ? t('My meals ({n})', { n: plan.length }) : t('My meals')}</H2>
            {plan.length > 0 && (
              // Tap for what the meals add up to. Looks like plain text on purpose: no score, no nudge to change anything.
              <Pressable hitSlop={8} accessibilityRole="button" accessibilityHint={t('At a glance')} onPress={() => { tap(); router.push('/glance'); }} style={({ pressed }) => [s.glance, pressed && { opacity: 0.6 }]}>
                <Text style={[s.forPeople, { flexShrink: 1 }]}>{mine.length ? tn(boxes, '{n} box', '{n} boxes') + ' · ' : forPeople + (macros.length ? ' · ' : '')}{macros.length ? t('about {kcal} kcal, {prot}g protein each', { kcal: avg('kcal'), prot: avg('prot') }) : ''}</Text>
                <Ionicons name={RTL ? 'chevron-back' : 'chevron-forward'} size={14} color={C.leaf} />
              </Pressable>
            )}
          </View>
        </View>

        <Steps />

        <PrepCard boxes={wanted} />

        {prepOn && <BoxesCard />}

        {!!undo && (
          <View style={s.undo}>
            <Text style={s.undoText}>{undo.t}</Text>
            <Pressable hitSlop={8} accessibilityRole="button" onPress={undoRenew}><Text style={s.undoBtn}>{t('Undo')}</Text></Pressable>
            <Pressable hitSlop={8}  accessibilityLabel={t('Dismiss')} onPress={() => setUndo(null)}><Ionicons name="close" size={18} color={C.muted} /></Pressable>
          </View>
        )}

        {plan.length > 0 && !showRenew && (
          <View style={s.tools}>
            <Tool icon="add" label={t('Add')} onPress={() => { tap(); if (mealRoom(state, pro) > 0 || need('meals')) router.navigate('/recipes?cat=all'); }} />
            <Tool icon="shuffle" label={t('Pick for me')} onPress={pick} />
            <Tool icon="refresh" label={t('New set')} onPress={() => { tap(); setUndo(null); setRenewOpen(true); }} />
            <Tool icon="trash-outline" label={t('Clear all')} onPress={() => renew('clear')} muted />
          </View>
        )}

        {showRenew && (
          <View style={s.renew}>
            <Text style={s.emptyTitle}>{allCooked ? t('All cooked! Ready for new meals?') : t('Start a new set of meals?')}</Text>
            <Muted>{t('Your current meals move to Past meals.')}</Muted>
            <View style={s.pickRow}>
              <Button title={tn(Math.min(prepOn ? prepMeals : state.pickN, mealRoom({ ...state, plan: [] }, pro)), 'Pick {n} new meal for me', 'Pick {n} new meals for me')} style={{ flex: 1 }} onPress={() => renew('pick')} />
              {!prepOn && <PickCount />}
            </View>
            {favPool.length > 0 && <Button title={'♥  ' + t('Pick from my favourites ({n})', { n: favPool.length })} kind="ghost" onPress={() => renew('favs')} />}
            <Button title={t('I’ll choose them myself')} kind="ghost" onPress={() => renew('choose')} />
            <Button title={t('Just clear them')} kind="ghost" onPress={() => renew('clear')} />
            {!allCooked && <Button title={t('Keep my meals')} kind="link" onPress={() => setRenewOpen(false)} />}
            {!state.week?.on && <Button title={t('Do this every week for me')} kind="link" onPress={() => { tap(); if (need('week')) router.push('/preferences'); }} />}
          </View>
        )}

        {!plan.length && (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>{t('No meals yet')}</Text>
            <Muted>{prepOn ? t('Choose 2 dinners to cook in one go. We’ll plan the cooking and the boxes.') : t('Add a few meals and we’ll make one grocery list for all of them.')}</Muted>
            <Button title={t('Add meals')} big onPress={() => router.navigate('/recipes?cat=all')} />
            <View style={s.pickRow}>
              <Button title={t('Pick {n} for me', { n: Math.min(prepOn ? prepMeals : state.pickN, mealRoom(state, pro)) })} kind="ghost" style={{ flex: 1 }} onPress={pick} />
              {!prepOn && <PickCount />}
            </View>
          </View>
        )}

        {noneFit && !showRenew && (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>{t('These meals are cooked one at a time')}</Text>
            <Muted>{t('{n} of our dinners can be cooked together. Swap some in, or keep yours and cook them as usual.', { n: Object.keys(PREP_TRACKS).length })}</Muted>
            <Button title={t('Swap in {n} for me', { n: Math.min(prepMeals, mealRoom({ ...state, plan: state.plan.filter((e) => e.cooked) }, pro)) || 1 })} onPress={swapToPrep} />
            <Button title={t('I’ll choose them myself')} kind="link" onPress={() => { tap(); router.navigate('/recipes?cat=all'); }} />
          </View>
        )}

        {[...plan].sort((a, b) => Number(!!a.cooked) - Number(!!b.cooked) || Number(mine.includes(b)) - Number(mine.includes(a))).map((e, k, list) => {
          const inPrep = mine.includes(e);
          const max = inPrep ? PREP_TRACKS[e.r].max : 12;
          const r = recipe(e.r)!;
          const m = info(r).macro;
          const open = () => router.push(`/recipe/${r.id}`);
          return (
            <Fragment key={e.r}>
            {mine.length > 0 && !inPrep && !e.cooked && mine.includes(list[k - 1]) && <><PrepCook mine={mine} /><View style={{ marginTop: 8, gap: 2 }}><Text style={s.sect}>{t('Cook these on their own')}</Text><Muted style={{ fontSize: 14 }}>{t(canPrep(e.r) ? 'One session takes up to 3 dinners.' : 'Tap Swap on one to cook it with the others.')}</Muted></View></>}
            <View style={[s.slot, e.cooked && { opacity: 0.7 }]}>
              <Pressable onPress={open} accessibilityLabel={t('Open {name}', { name: rName(r) })}>
                <Photo r={r} style={s.thumb} />
              </Pressable>
              <View style={s.body}>
                <View style={s.top}>
                  <Pressable style={{ flex: 1 }} onPress={open}>
                    <Text style={s.name} numberOfLines={2}>{rName(r)}</Text>
                  </Pressable>
                  <Pressable hitSlop={10} accessibilityLabel={t('Remove {name}', { name: rName(r) })} onPress={() => { tap(); track('meal_removed', { recipe: r.id, from: 'my_meals' }); update(actions.removeMeal(r.id)); }}>
                    <Ionicons name="close" size={20} color={C.muted} />
                  </Pressable>
                </View>
                {/* Time and calories, then a clear way straight into cooking. */}
                <Muted numberOfLines={1} style={{ marginTop: -4 }}>{e.cooked ? '✓ ' + t('Cooked') : inPrep ? tn(e.s, '{n} box', '{n} boxes') + (m ? ` · ${m.kcal} ${t('kcal')}` : '') : `${timeText(r.t)}${m ? ` · ${m.kcal} ${t('kcal')}` : ''}`}</Muted>
                {inPrep ? (
                  <View style={s.mid}>
                    <Muted style={{ flex: 1, color: C.ink, fontSize: 14, lineHeight: 19 }}>{keepsText(r.id)}</Muted>
                    <Heart id={r.id} from="my_meals" size={22} style={{ padding: 4 }} />
                  </View>
                ) : <View style={s.mid}>
                  <Pressable
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`${t(e.cooked ? 'Cook again' : 'Cook')} ${rName(r)}`}
                    onPress={() => { tap(); track('cook_started', { recipe: r.id, from: 'my_meals', in_plan: true }); router.push(`/cook/${r.id}?s=${e.s}`); }}
                    style={({ pressed }) => [s.cook, e.cooked && s.cookSoft, pressed && { opacity: 0.7 }]}
                  >
                    <Ionicons name="play" size={16} color={e.cooked ? C.leaf : C.leafInk} />
                    <Text style={[s.cookText, e.cooked && { color: C.leaf }]}>{t(e.cooked ? 'Cook again' : 'Cook')}</Text>
                  </Pressable>
                  <View style={{ flex: 1 }} />
                  <Heart id={r.id} from="my_meals" size={22} style={{ padding: 4 }} />
                </View>}
                <View style={s.bottom}>
                  {/* Meal prep: boxes go in twos, so no half cans or half onions are left over. */}
                  <Stepper value={e.s} label={String(e.s)} compact onChange={(v) => update(actions.setServings(r.id, inPrep ? Math.max(2, Math.min(max, e.s + 2 * Math.sign(v - e.s))) : v))} />
                  <View style={{ flex: 1 }} />
                  {!e.cooked && (
                    <Pressable hitSlop={6} accessibilityRole="button" accessibilityLabel={t('Swap {name} for another meal', { name: rName(r) })} onPress={() => swap(r.id)} style={({ pressed }) => [s.swap, pressed && { opacity: 0.6 }]}>
                      <Ionicons name="swap-horizontal" size={16} color={C.leaf} />
                      <Text style={s.swapText}>{t('Swap')}</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            </View>
            {mine.length > 0 && inPrep && k === mine.length - 1 && (list.length === mine.length || !!list[k + 1]?.cooked) && <PrepCook mine={mine} />}
            </Fragment>
          );
        })}

        {plan.length > 0 && <Button title={tn(items, 'See grocery list ({n} item)', 'See grocery list ({n} items)')} kind={mine.length ? 'ghost' : 'primary'} big onPress={() => router.navigate('/list')} />}

        {!!note && <Muted style={{ textAlign: 'center', color: C.ink }}>{note}</Muted>}

        <ShapeMealset />

        <View style={s.links}>
          {state.favs.length > 0 && <Button title={'♥ ' + t('My favourites ({n})', { n: state.favs.length })} kind="link" onPress={() => router.push('/favourites')} />}
          {plan.length > 0 && <Button title={t('Save this plan')} kind="link" onPress={savePlan} />}
          {state.saved.length > 0 && <Button title={t('Saved plans ({n})', { n: state.saved.length })} kind="link" onPress={() => router.push('/saved')} />}
          {((state.past?.length || 0) > 0 || (state.log?.length || 0) > 0) && <Button title={t('Past meals')} kind="link" onPress={() => router.push('/past')} />}
        </View>
      </ScrollView>
    </View>
  );
}

/** Meal prep: the one big button that cooks these dinners in one go, and a line when the boxes don't add up. */
function PrepCook({ mine }: { mine: PlanEntry[] }) {
  const { state, update } = useStore();
  const plan = prepPlan(mine.map(({ r, s }) => ({ r, s })));
  if (!plan) return null;
  const about = timeText(planMinutes(plan));
  const days = state.prep?.days || 4;
  const boxes = mine.reduce((a, e) => a + e.s, 0), need = state.hh * days;
  const spare = boxPlan(mine, state.hh).filter((b) => b.spare);
  const note = boxes < need ? (mine.length < MAX_PREP_MEALS
    ? tn(boxes, 'This makes {n} box. Add a dinner to cover all {days} days.', 'This makes {n} boxes. Add a dinner to cover all {days} days.', { days })
    : tn(boxes, 'This makes {n} box, the most for one session.', 'This makes {n} boxes, the most for one session.'))
    : spare.length ? t('Some of the {meals} won’t keep until you get to it. Swap it for one that freezes well, or make fewer boxes.', { meals: spare.map((b) => PREP_TRACKS[b.r].short).join(t(' and ')) })
    : mine.length === 1 ? t('Add one more dinner and cook both at once.') : '';
  return (
    <View style={{ gap: 8 }}>
      {!!note && <Muted style={{ fontSize: 14, lineHeight: 20 }}>{note}</Muted>}
      <Button
        title={resumes(state) ? t('Carry on cooking') : t(mine.length > 1 ? 'Cook them together · {time}' : 'Cook it · {time}', { time: about })}
        big
        onPress={() => { tap(); openPrep(state, update); }}
      />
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
  const { state, update } = useStore();
  const plan = state.plan.filter((e) => recipe(e.r));
  const toGet = plan.length ? listModel(state).toGet : 0;
  const cooked = plan.filter((e) => e.cooked).length;
  const next = plan.find((e) => !e.cooked);
  const prep = !!state.prep?.on && together(plan).length > 0;
  const steps: { key: string; label: string; sub: string; done: boolean; go: () => void }[] = [
    { key: 'choose', label: t('Choose'), sub: plan.length ? tn(plan.length, '{n} meal', '{n} meals') : t('Pick meals'), done: plan.length > 0, go: () => router.navigate('/recipes?cat=all') },
    { key: 'shop', label: t('Shop'), sub: !plan.length ? t('Grocery list') : toGet ? t('{n} to buy', { n: toGet }) : t('All bought'), done: plan.length > 0 && toGet === 0, go: () => router.navigate('/list') },
    { key: 'cook', label: t('Cook'), sub: prep && !cooked ? t(together(plan).length > 1 ? 'All together' : 'Step by step') : plan.length ? t('{n} of {total} cooked', { n: cooked, total: plan.length }) : t('Step by step'), done: plan.length > 0 && cooked === plan.length, go: () => (prep ? openPrep(state, update) : next ? router.push(`/cook/${next.r}?s=${next.s}`) : router.navigate('/recipes?cat=all')) },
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
              accessibilityLabel={`${x.label}: ${x.sub}${x.done ? ', ' + t('done') : now ? ', ' + t('next step') : ''}`}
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
  if (thanks) return <View style={s.shape}><Muted style={{ textAlign: 'center' }}>{t('Thanks! That helps us decide what to build next.')}</Muted></View>;
  if (!ask) return null;
  const answer = (key: string) => {
    track('premium_interest', { choice: key, meals_cooked_total: state.cooks || 0 });
    update((st) => ({ ...st, premiumAsk: key }));
    setThanks(key !== 'no');
  };
  return (
    <View style={s.shape}>
      <Text style={s.emptyTitle}>{t('Help shape Mealset')}</Text>
      <Muted>{t('We’re thinking about a few extras. Which one would you use most?')}</Muted>
      <View style={{ gap: 6 }}>
        {PREMIUM_IDEAS.map((x) => <Button key={x.key}  title={t(x.label)} kind="ghost" onPress={() => answer(x.key)} />)}
      </View>
      <Button title={t('None of these')} kind="link" onPress={() => answer('no')} />
    </View>
  );
}

const s = StyleSheet.create({
  shape: { gap: 8, padding: 14, backgroundColor: C.surface, borderRadius: 14, marginTop: 4 },
  main: { padding: 16, gap: 12, paddingBottom: 40 },
  empty: { gap: 12, padding: 16, backgroundColor: C.surface, borderRadius: 14 },
  emptyTitle: { fontFamily: F.display, fontSize: 17, color: C.ink },
  pickRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sect: { fontFamily: F.display, fontSize: 17, color: C.ink },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tools: { flexDirection: 'row', gap: 8 },
  tool: { flex: 1, alignItems: 'center', gap: 3, backgroundColor: C.surface, borderRadius: 12, paddingVertical: 10, ...shadow },
  toolText: { fontFamily: F.semibold, fontSize: 12, color: C.ink },
  undo: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14, ...shadow },
  undoText: { flex: 1, fontFamily: F.body, fontSize: 14, color: C.ink },
  undoBtn: { fontFamily: F.semibold, fontSize: 15, color: C.leaf },
  renew: { gap: 10, padding: 14, backgroundColor: C.leafSoft, borderRadius: 14 },
  slot: { flexDirection: 'row', gap: 12, backgroundColor: C.surface, borderRadius: 14, padding: 10, ...shadow },
  body: { flex: 1, gap: 6, justifyContent: 'space-between' },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  thumb: { width: 134, height: 134, borderRadius: 11 },
  name: { fontFamily: F.display, fontSize: 16, lineHeight: 20, color: C.ink },
  steps: { flexDirection: 'row', backgroundColor: C.surface, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 4, ...shadow },
  stepWrap: { flex: 1, flexDirection: 'row', alignItems: 'flex-start' },
  stepLine: { position: 'absolute', start: '-50%', end: '50%', marginStart: 18, marginEnd: 18, top: 11, height: 2, borderRadius: 1, backgroundColor: C.line },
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
  glance: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' },
  forPeople: { fontFamily: F.body, fontSize: 13, color: C.muted },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 8 },
});
