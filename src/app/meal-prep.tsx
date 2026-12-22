// Meal prep, on its own screen: choose which dinners to cook in one go, and how many boxes of each.
// Everything here is a draft. My meals and the grocery list change only when they tap "Update My meals".
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PREP_TRACKS } from '../data/prepTracks';
import { t, tn } from '../i18n';
import { track } from '../lib/analytics';
import { recipe, rName, shoppingCount, timeText } from '../lib/logic';
import { prepIdeas } from '../lib/pick';
import { boxPlan, canPrep, MAX_PREP_MEALS, planMinutes, prepPlan, type PrepMeal } from '../lib/prepPlan';
import { mealRoom, usePro } from '../lib/premium';
import { actions, useStore } from '../lib/store';
import { Button, H3, Muted, Photo, Stepper, tap } from '../ui/kit';
import { BoxesCard, keepsText, openRun } from '../ui/PrepKit';
import { C, F, shadow } from '../ui/theme';

const IDEAS = 3;
const list = (x: string[]) => (x.length > 1 ? x.slice(0, -1).join(', ') + t(' and ') + x[x.length - 1] : x[0] || '');
type Row = PrepMeal & { on: boolean };

export default function MealPrep() {
  const { state, update } = useStore();
  const { pro, need } = usePro();
  const insets = useSafeAreaInsets();
  const plan = state.plan.filter((e) => recipe(e.r));
  // Starts with the meals from My meals that can be cooked together; no more servings than fit in one pot.
  // Left a session half way? Then its meals are the ones ticked.
  const run = openRun(state);
  const [draft, setDraft] = useState<Row[]>(() => plan.filter((e) => !e.cooked && canPrep(e.r))
    .map((e, i) => ({ r: e.r, s: Math.min(e.s, PREP_TRACKS[e.r].max), on: run ? run.meals.some((m) => m.r === e.r) : i < MAX_PREP_MEALS })));
  const rows = draft.filter((d) => !plan.some((e) => e.r === d.r && e.cooked));
  const on: PrepMeal[] = rows.filter((d) => d.on).map(({ r, s }) => ({ r, s }));
  const full = on.length >= MAX_PREP_MEALS;
  const others = plan.filter((e) => !e.cooked && !canPrep(e.r));

  const find = (chosen: PrepMeal[], shown: string[]) => prepIdeas(state, chosen, IDEAS, [...shown, ...plan.map((e) => e.r)]);
  const [ideas, setIdeas] = useState(() => ({ now: find(on, []), seen: [] as string[] }));
  const more = () => {
    tap();
    const seen = [...ideas.seen, ...ideas.now], mine = rows.map((x) => x.r);
    const next = find(on, [...seen, ...mine]);
    // Seen them all? Start again.
    setIdeas(next.length ? { now: next, seen } : { now: find(on, mine), seen: [] });
  };

  // What My meals doesn't have yet.
  const added = on.filter((m) => !plan.some((e) => e.r === m.r));
  const changed = on.filter((m) => plan.some((e) => e.r === m.r && e.s !== m.s));
  const dirty = added.length + changed.length > 0;

  const setRow = (r: string, x: Partial<Row>) => setDraft(draft.map((d) => (d.r === r ? { ...d, ...x } : d)));
  const toggle = (d: Row) => {
    tap();
    // A suggestion that's taken off again just goes back to not being chosen.
    if (d.on && !plan.some((e) => e.r === d.r)) setDraft(draft.filter((x) => x.r !== d.r));
    else if (d.on || !full) setRow(d.r, { on: !d.on });
  };
  const add = (r: string) => {
    tap();
    if (mealRoom(state, pro) - added.length <= 0) { need('meals'); return; }
    const next = [...draft.filter((x) => x.r !== r), { r, s: Math.min(state.hh, PREP_TRACKS[r].max), on: true }];
    setDraft(next);
    setIdeas({ now: prepIdeas(state, next.filter((x) => x.on), IDEAS, [...next.map((x) => x.r), ...ideas.seen, ...plan.map((e) => e.r)]), seen: ideas.seen });
  };

  const cooking = on.length ? prepPlan(on) : null;
  const resumes = !!run && run.meals.length === on.length && on.every((m) => run.meals.some((x) => x.r === m.r && x.s === m.s));
  const apply = () => { tap(); track('prep_applied', { added: added.length, changed: changed.length }); update(actions.applyPrep(on)); };
  const cook = () => {
    tap();
    if (state.prepRun && !resumes) update(actions.setRun(undefined));
    router.push(`/prep?m=${on.map((m) => `${m.r}.${m.s}`).join(',')}`);
  };

  const boxes = on.reduce((a, m) => a + m.s, 0);
  const spare = boxPlan(on, state.hh).filter((b) => b.spare);
  const short = (m: { r: string }) => t(PREP_TRACKS[m.r].short);
  const note = resumes ? t('You started cooking these and stopped at step {n}.', { n: run!.i + 1 }) : dirty ? [
    added.length ? t('Adds {meals} to My meals.', { meals: list(added.map(short)) }) : '',
    changed.length ? t('Changes {meals}.', { meals: list(changed.map((m) => t('{meal} to {n} servings', { meal: short(m), n: m.s }))) }) : '',
    t('Your grocery list updates too.'),
  ].filter(Boolean).join(' ')
    : spare.length ? t('Some of the {meals} won’t keep until you get to it. Make fewer, or choose a dinner that freezes well.', { meals: list(spare.map(short)) })
    : tn(boxes, 'Makes {n} box.', 'Makes {n} boxes.') + (on.length && on.every((m) => m.s <= state.hh) ? ' ' + t('Tap + to have more for later.') : '');
  const items = shoppingCount(plan);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={s.main}>
        <Muted>{t('Cook a few dinners in one go and store them in boxes for later.')}</Muted>
        <BoxesCard />

        {rows.length > 0 && <H3>{t('Cook together')}</H3>}
        {rows.map((d) => {
          const r = recipe(d.r)!;
          return (
            <View key={d.r} style={s.row}>
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: d.on, disabled: !d.on && full }} accessibilityLabel={rName(r)} onPress={() => toggle(d)} style={[s.main2, !d.on && { opacity: 0.55 }]}>
                <View style={[s.box, d.on && s.boxOn]}>{d.on && <Ionicons name="checkmark" size={16} color={C.leafInk} />}</View>
                <Photo r={r} style={s.photo} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={s.name} numberOfLines={3}>{rName(r)}</Text>
                  <Text style={s.sub}>{keepsText(d.r)}</Text>
                </View>
              </Pressable>
              {d.on && <Stepper value={d.s} label={String(d.s)} compact max={PREP_TRACKS[d.r].max} onChange={(v) => setRow(d.r, { s: v })} />}
            </View>
          );
        })}
        {others.length > 0 && (
          <Muted style={s.small}>{rows.length
            ? t('Cook as usual: {meals}. Not made for cooking in one go.', { meals: list(others.map((e) => rName(recipe(e.r)!))) })
            : t('The meals you chose aren’t made for cooking in one go. They stay in My meals, and you can add some of these.')}</Muted>
        )}

        {!rows.length && state.boxes ? null : full ? <Muted style={s.small}>{t('3 dinners is the most for one session.')}</Muted> : ideas.now.length > 0 && (
          <>
            <H3 style={{ marginTop: 6 }}>{t('Add a dinner')}</H3>
            {ideas.now.map((id) => {
              const r = recipe(id)!;
              return (
                <Pressable key={id} accessibilityRole="button" accessibilityLabel={t('Add {name}', { name: rName(r) })} onPress={() => add(id)} style={({ pressed }) => [s.row, pressed && { opacity: 0.7 }]}>
                  <Photo r={r} style={s.photo} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={s.name} numberOfLines={2}>{rName(r)}</Text>
                    <Text style={s.sub}>{keepsText(id)}</Text>
                  </View>
                  <Ionicons name="add-circle" size={30} color={C.leaf} />
                </Pressable>
              );
            })}
            <Button title={t('Other ideas')} kind="link" onPress={more} />
          </>
        )}
      </ScrollView>

      {!!cooking && (
        <View style={[s.bar, { paddingBottom: 12 + insets.bottom }]}>
          <Muted style={[s.small, { textAlign: 'center' }]}>{note}</Muted>
          {dirty ? <Button title={t('Update My meals')} big onPress={apply} /> : (
            <>
              <Button title={resumes ? t('Continue from step {n}', { n: run!.i + 1 }) : t(on.length > 1 ? 'Cook them together · {time}' : 'Cook it · {time}', { time: timeText(planMinutes(cooking)) })} big onPress={cook} />
              {resumes ? <Button title={t('Stop this session')} kind="link" onPress={() => { track('prep_stopped', { step: run!.i + 1 }); update(actions.setRun(undefined)); }} /> : items > 0 && <Button title={tn(items, 'See grocery list ({n} item)', 'See grocery list ({n} items)')} kind="link" onPress={() => router.dismissTo('/list')} />}
            </>
          )}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  main: { padding: 16, gap: 12, paddingBottom: 32 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.surface, borderRadius: 14, padding: 10, ...shadow },
  main2: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  box: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: '#B7C4BC', alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: C.leaf, borderColor: C.leaf },
  photo: { width: 56, height: 56, borderRadius: 10 },
  name: { fontFamily: F.display, fontSize: 15, lineHeight: 19, color: C.ink },
  sub: { fontFamily: F.body, fontSize: 13, color: C.muted },
  small: { fontSize: 14, lineHeight: 20 },
  bar: { gap: 8, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg },
});
