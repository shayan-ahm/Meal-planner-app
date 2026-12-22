// Meal prep cook mode: one combined plan for up to 4 dinners, one step at a time, with a timer for
// everything that is cooking by itself. Normal cook mode (cook/[id].tsx) is a separate screen.
import Ionicons from '@expo/vector-icons/Ionicons';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { prepFact } from '../data/prep';
import { CUT_SIZE, PREP_TRACKS, type PrepText } from '../data/prepTracks';
import { track } from '../lib/analytics';
import { fmt, recipe, rName, stepMinutes, timeText } from '../lib/logic';
import {
  amountText, blockSteps, boxPlan, fillText, planMinutes, prepPlan, RICE_LOW, sortMeals, type PlanStep, type PrepMeal, type PrepPlan,
} from '../lib/prepPlan';
import { actions, useStore } from '../lib/store';
import type { PrepRun } from '../lib/types';
import { eatBy, openRun } from '../ui/PrepKit';
import { Button, Muted, Photo, T, tap } from '../ui/kit';
import { C, F, ls, shadow } from '../ui/theme';
import { t, tn } from '../i18n';

const beep = require('../../assets/sounds/timer.wav');
const clock = () => Date.now();
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const list = (x: string[]) => (x.length > 1 ? x.slice(0, -1).join(', ') + t(' and ') + x[x.length - 1] : x[0] || '');
const short = (id: string) => t(PREP_TRACKS[id].short);

/** One screen: a plan step, and for cooking which of its small steps. */
type Page = { st: PlanStep; k: number; last: boolean };
const pagesOf = (p: PrepPlan): Page[] => p.steps.flatMap((st): Page[] => (st.k === 'cook'
  ? blockSteps(st.r, st.block).map((_, k, a) => ({ st, k, last: k === a.length - 1 }))
  : [{ st, k: 0, last: true }]));

export default function Prep() {
  useKeepAwake();
  const { state, update } = useStore();
  const insets = useSafeAreaInsets();
  // A session left half way opens on the overview, to continue or start over.
  const [left] = useState(() => openRun(state));
  const [going, setGoing] = useState(false);
  const run = going ? state.prepRun : undefined;
  const [sorted] = useState(() => sortMeals(state.plan));
  const meals = run?.meals || left?.meals || sorted.cook;
  const key = JSON.stringify(meals);
  const plan = useMemo(() => prepPlan(JSON.parse(key)), [key]);
  const pages = useMemo(() => (plan ? pagesOf(plan) : []), [plan]);
  const units = state.prefs.units;
  const by = (r: string) => meals.find((m) => m.r === r)!;

  const set = (x: Partial<PrepRun>) => update((st) => (st.prepRun ? { ...st, prepRun: { ...st.prepRun, ...x } } : st));

  /* ----- Timers: kept as end times, so they stay right when the app is closed for a bit ----- */
  const timers = run?.timers;
  const [now, setNow] = useState(clock);
  const running = !!timers && Object.keys(timers).length > 0;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(clock()), 500);
    return () => clearInterval(id);
  }, [running]);
  const player = useAudioPlayer(beep);
  useEffect(() => { setAudioModeAsync({ playsInSilentMode: true }).catch(() => {}); }, []);
  const rang = useRef(new Set<string>());
  useEffect(() => {
    for (const [k, end] of Object.entries(timers || {})) {
      const id = `${k}${end}`;
      if (end > now || rang.current.has(id)) continue;
      rang.current.add(id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      Vibration.vibrate([0, 300, 150, 300]);
      try { player.seekTo(0); player.play(); } catch {}
    }
  }, [timers, now, player]);
  const startTimer = (k: string, mins: number): Record<string, number> => { const at = clock(); setNow(at); return { ...(timers || {}), [k]: at + mins * 60000 }; };
  const without = (k: string) => { const x = { ...(timers || {}) }; delete x[k]; return x; };

  const exit = () => {
    tap();
    // Only had a look at the first step: nothing to come back to.
    if (run && run.i === 0 && !Object.values(run.done).some(Boolean)) update(actions.setRun(undefined));
    if (router.canGoBack()) router.back(); else router.replace('/');
  };
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const i = run?.i ?? -1; // -1 = the overview
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [i]);

  if (!plan) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, padding: 24, paddingTop: insets.top + 24, gap: 16 }}>
        <Text style={s.title}>{t('These are best cooked one at a time')}</Text>
        <LeftOut sorted={sorted} />
        <Button title={t('Close')} onPress={exit} />
      </View>
    );
  }

  const start = () => {
    track('prep_started', { meals: meals.length, servings: meals.reduce((a, m) => a + m.s, 0), minutes: planMinutes(plan) });
    update(actions.setRun({ meals, i: 0, at: clock(), timers: {}, done: {} }));
    setGoing(true);
  };
  const done = run?.done || {};
  const tick = (k: string) => { tap(); set({ done: { ...done, [k]: !done[k] } }); };

  const page = pages[i];
  const packing = i >= pages.length;
  /** Remembers that a step's timer was started. */
  const timerKey = (st: PlanStep) => `timer${pages.findIndex((p) => p.st === st)}`;
  /** This step needs something that is still cooking by itself. */
  const waitFor = page?.st.k === 'cook' && page.st.back && page.k === 0 && !done[timerKey(page.st)] && (timers?.[page.st.r] || 0) > now ? page.st.r : page?.st.k === 'box' && (timers?.rice || 0) > now ? 'rice' : packing && running ? Object.keys(timers!).sort((a, b) => timers![b] - timers![a]).find((k) => k !== 'step' && timers![k] > now) || '' : '';

  const next = () => {
    if (!run) return;
    if (waitFor) { set({ timers: without(waitFor) }); return; }
    if (packing) {
      track('prep_finished', { meals: meals.length, minutes: Math.round((clock() - run.at) / 60000), planned: planMinutes(plan) });
      update(actions.finishPrep(meals));
      if (router.canGoBack()) router.back(); else router.replace('/');
      return;
    }
    const st = page.st;
    let tm = timers || {};
    const d = { ...done };
    if ('step' in tm && tm.step <= clock()) tm = without('step');
    // We've come back to this meal, so its last timer has done its job.
    if (st.k === 'cook' && st.back && tm[st.r] <= clock()) { tm = { ...tm }; delete tm[st.r]; }
    // The first round's rice is in its boxes now.
    if (st.k === 'box' && tm.rice <= clock()) { tm = { ...tm }; delete tm.rice; }
    // Going back and forth must not restart a timer.
    const once = timerKey(st);
    if (page.last && !d[once]) {
      if (st.k === 'cook' && st.ends) { tm = { ...tm, ...pickOne(startTimer(st.r, PREP_TRACKS[st.r].blocks[st.block].wait!), st.r) }; d[once] = true; }
      if ((st.k === 'setout' || st.k === 'tidy') && st.rice) { tm = { ...tm, ...pickOne(startTimer('rice', RICE_LOW), 'rice') }; d[once] = true; }
    }
    set({ i: i + 1, timers: tm, done: d });
  };
  const back = () => { if (run) set({ i: Math.max(0, i - 1) }); };

  /* ----- What's cooking by itself, always on top ----- */
  const lines = Object.entries(timers || {}).filter(([k, end]) => k !== waitFor && !(page?.st.k === 'cook' && page.st.back && page.st.r === k && end <= now)).sort((a, b) => a[1] - b[1]).map(([k, end]) => {
    const left = Math.max(0, Math.ceil((end - now) / 1000));
    const from = pages.slice(0, i).reverse().find((p) => p.st.k === 'cook' && p.st.r === k && p.st.ends)?.st;
    // Goes on cooking after the next step, so the heat stays on.
    const more = from?.k === 'cook' && !!PREP_TRACKS[k].blocks[from.block + 1]?.wait;
    const b = from?.k === 'cook' ? PREP_TRACKS[k].blocks[from.block] : undefined;
    const mind = b?.mind;
    const name = k === 'rice' ? t('Rice') : k === 'step' ? t('Timer') : cap(short(k));
    const over = left === 0;
    const text = k === 'rice' ? (over ? t('Turn off the heat and leave the lid on.') : t('On low, with the lid on'))
      : k === 'step' ? (over ? t('Time’s up') : '')
      : over && b?.due ? t(b.due)
      : b?.oven ? (over ? t('Take it out of the oven now.') : mind ? t(mind) : t('In the oven'))
      : over && more ? t('Finish what you’re doing, then come back to it. It can bubble gently until then.')
      : over ? t('Turn off the heat. It can wait, you’ll come back to it soon.') : mind ? t(mind) : t('Simmering');
    return (
      <View key={k} style={[s.timer, over && s.timerOver]} accessibilityLiveRegion={over ? 'assertive' : 'none'}>
        <Ionicons name={over ? 'notifications' : 'timer-outline'} size={20} color={over ? '#fff' : C.leaf} />
        <View style={{ flex: 1 }}>
          <Text style={[s.timerName, over && { color: '#fff' }]}>{name}</Text>
          {!!text && <Text style={[s.timerText, over && { color: '#fff' }]}>{text}</Text>}
        </View>
        {over || k === 'step' ? (
          <Pressable hitSlop={8} accessibilityRole="button" onPress={() => { tap(); try { player.pause(); } catch {} set({ timers: without(k) }); }} style={[s.ok, !over && { backgroundColor: 'transparent' }]}>
            {over ? <Text style={s.okText}>{t('Done')}</Text> : <Text style={s.clock}>{mmss(left)}  ✕</Text>}
          </Pressable>
        ) : <Text style={s.clock}>{mmss(left)}</Text>}
      </View>
    );
  });

  let body: ReactNode, label = t('Next');
  if (!run) {
    body = <Overview plan={plan} meals={meals} sorted={sorted} people={state.hh} />;
  } else if (waitFor) {
    const left = Math.max(0, Math.ceil(((timers?.[waitFor] || 0) - now) / 1000));
    label = t('It’s ready, go on');
    body = (
      <>
        <Text style={s.kicker}>{t('Nothing to do right now')}</Text>
        <Text style={s.title}>{waitFor === 'rice' ? t('Waiting for the rice') : t('Waiting for the {meal}', { meal: short(waitFor) })}</Text>
        <Text style={s.bigClock}>{mmss(left)}</Text>
        <T style={s.text}>{t('A good moment to wash up and get your boxes out.')}</T>
      </>
    );
  } else if (packing) {
    label = t('All packed');
    body = <Pack meals={meals} boxed={plan.rounds.length > 1 ? plan.rounds[0].of : []} people={state.hh} at={run.at} units={units} />;
  } else {
    const st = page.st;
    const oven = st.heat && page.k === (st.heatPage || 0) ? <OvenNote deg={st.heat} /> : null;
    if (st.k === 'chop') {
      const potato = plan.rounds[1]?.of.some((r) => PREP_TRACKS[r].chop.some(([id]) => id === 'potato'));
      body = (
        <>
          <Text style={s.title}>{t('Chop everything')}</Text>
          <Muted>{t(meals.length > 1 ? 'Keep each meal’s pieces in their own bowls.' : 'Put them in bowls, ready to cook.')}</Muted>
          {oven}
          {plan.rounds.length > 1 && <Muted>{t(potato ? 'The {meals} cook in the second round. Keep those bowls in the fridge, the potatoes covered with cold water. Dry them well before cooking.' : 'The {meals} cook in the second round. Keep those bowls in the fridge.', { meals: list(plan.rounds[1].of.map(short)) })}</Muted>}
          <View>
            {st.lines.map((l) => (
              <Check key={l.ing} on={!!done['c' + l.ing]} onPress={() => tick('c' + l.ing)} title={cap(amountText(l.ing, l.q, units))}>
                {l.uses.map((u) => {
                  const size = CUT_SIZE[u.cut];
                  return (
                    <View key={u.r} style={s.use}>
                      <Text style={s.useText}>{l.uses.length > 1 ? amountOnly(l.ing, u.q, units) + ' ' : ''}{l.uses.length > 1 ? t(u.cut) : cap(t(u.cut))}{size ? `, ${t(size)}` : ''}</Text>
                      {meals.length > 1 && <Text style={s.tag}>{cap(short(u.r))}</Text>}
                    </View>
                  );
                })}
              </Check>
            ))}
          </View>
        </>
      );
    } else if (st.k === 'rice') {
      const water = st.cups * 2;
      const names = st.of.map(short);
      body = (
        <>
          <Text style={s.title}>{t('Start the rice')}</Text>
          {oven}
          <T style={s.text}>{t('Rinse {rice} in a sieve. Put it in a pot with {water} cups water and a pinch of salt. Turn the heat to high.', { rice: amountText('rice', st.cups, units), water: fmt(water) })}</T>
          {meals.length > 1 && <Muted>{names.length > 1 ? t('One pot for the {meals}.', { meals: list(names) }) : t('This is for the {meals}.', { meals: names[0] })}</Muted>}
        </>
      );
    } else if (st.k === 'setout' || st.k === 'tidy') {
      if (st.rice) label = t('Rice is on low, next');
      body = (
        <>
          <Text style={s.title}>{t(st.k === 'tidy' ? 'Wash up while the rice heats' : 'Set out the rest')}</Text>
          {st.k === 'setout' && <Muted>{t('Measure these now, so cooking is easy later.')}</Muted>}
          {oven}
          {st.rice && <Note icon="flame-outline">{t('When the rice boils (5 to 7 minutes): lid on, heat to low. Then tap the button below to start its timer.')}</Note>}
          {st.k === 'setout' && st.list.map((l) => (
            <View key={l.r} style={{ marginTop: 4 }}>
              {meals.length > 1 && <Text style={s.kicker}>{short(l.r)}</Text>}
              {l.items.map((x) => (
                <Check key={x.ing} small on={!!done[`s${l.r}${x.ing}`]} onPress={() => tick(`s${l.r}${x.ing}`)} title={amountText(x.ing, x.q, units)}>
                  {x.rinse && <Text style={s.useText}>{t(x.ing === 'quinoa' ? 'Rinse it in a sieve' : x.ing.endsWith('lentils') ? 'Rinse them in a sieve' : 'Drain and rinse them')}</Text>}
                </Check>
              ))}
            </View>
          ))}
        </>
      );
    } else if (st.k === 'boxrice') {
      body = (
        <>
          <Text style={s.title}>{t('Box up the rice')}</Text>
          <T style={s.text}>{t('Spoon the cooked rice into the boxes for the {meals}, so it can cool. The rest goes on top later.', { meals: list(st.of.map(short)) })}</T>
        </>
      );
    } else if (st.k === 'box') {
      body = (
        <>
          <Text style={s.title}>{t('Box up the first round')}</Text>
          {oven}
          <T style={s.text}>{t('Fill the boxes for the {meals}, no deeper than 5 cm (2 in). Lids on once they stop steaming, then into the fridge.', { meals: list(st.of.map(short)) })}</T>
          {st.of.filter((r) => PREP_TRACKS[r].pack).map((r) => <T key={r} style={s.text}><Text style={{ fontFamily: F.semibold }}>{cap(short(r))}: </Text>{fillText(t(PREP_TRACKS[r].pack!), by(r), units)}</T>)}
          {st.of.some((r) => PREP_TRACKS[r].rice) && !plan.steps.some((x) => x.k === 'boxrice' && x.at < st.at) && <T style={s.text}>{t('The rice goes in the same box as its meal.')}</T>}
          <T style={s.text}>{t('Then wash the pots and pans. You need them again for the {meals}.', { meals: list(plan.rounds[1].of.map(short)) })}</T>
        </>
      );
    } else if (st.k === 'cook') {
      const x = blockSteps(st.r, st.block)[page.k];
      const w = PREP_TRACKS[st.r].blocks[st.block].wait;
      if (page.last && st.ends) label = t(st.oven ? 'It’s in the oven, next' : 'It’s cooking, next');
      const mins = page.last && st.ends ? 0 : stepMinutes(x[1]);
      const after = st.next ? pages.slice(i).find((p) => p.st.k === 'cook' && p.st.oven)?.st : undefined;
      body = (
        <>
          {oven}
          <StepBody m={by(st.r)} x={x} units={units} many={meals.length > 1} />
          {page.k === 0 && st.next === 0 && <Note icon="flame-outline">{t('Turn off the oven when this is done.')}</Note>}
          {page.k === 0 && after?.k === 'cook' && <Note icon="flame-outline">{t(st.next === PREP_TRACKS[st.r].blocks[st.block - 1].oven ? 'Leave the oven on for the {meal}.' : 'Leave the oven on, but set it to {c}°C ({f}°F) for the {meal}.', { meal: short(after.r), c: st.next!, f: fahrenheit(st.next!) })}</Note>}
          {page.last && !!st.ends && <Note icon="timer-outline">{t('Then it cooks by itself for {n} minutes. The timer starts when you tap the button below.', { n: w! })}</Note>}
          {page.last && st.pack && <Note icon="cube-outline">{t('This one is finished early. Fill its boxes now, so it can cool while you cook the rest.')}</Note>}
          {mins > 0 && !timers?.step && (
            <Pressable accessibilityRole="button" onPress={() => { tap(); set({ timers: startTimer('step', mins) }); }} style={({ pressed }) => [s.timerBtn, pressed && { opacity: 0.7 }]}>
              <Text style={s.timerBtnText}>⏱  {t('Start {n} min timer', { n: mins })}</Text>
            </Pressable>
          )}
        </>
      );
    } else {
      body = (
        <>
          {oven}
          <StepBody m={by(st.r)} x={PREP_TRACKS[st.r][st.k]!} units={units} many={meals.length > 1} />
          {!!plan.rounds[1]?.of.includes(st.r) && <Note icon="snow-outline">{t('This one cooks in the second round. Keep it in the fridge until then.')}</Note>}
        </>
      );
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }}>
      <View style={s.bar}>
        <View style={{ flex: 1 }}>
          <Text style={s.barText}>{!run ? t('Your cooking plan') : packing && !waitFor ? t('Last step') : t('Step {n} of {total}', { n: Math.min(i, pages.length) + 1, total: pages.length + 1 })}</Text>
        </View>
        <Pressable hitSlop={10} accessibilityRole="button" accessibilityLabel={t('Exit cooking')} onPress={exit} style={s.exit}>
          <Text style={s.exitText}>✕  {t('Exit')}</Text>
        </Pressable>
      </View>
      {run && <View style={s.prog}><View style={[s.progOn, { width: `${Math.round(((Math.min(i, pages.length) + 1) / (pages.length + 1)) * 100)}%` }]} /></View>}
      {lines.length > 0 && <View style={s.timers}>{lines}</View>}
      <ScrollView ref={scroll} contentContainerStyle={s.body}>{body}</ScrollView>
      <View style={[s.nav, { paddingBottom: 12 + insets.bottom }]}>
        {!run ? (
          <>
            {!!left && <Button title={t('Start over')} kind="ghost" big onPress={start} />}
            <Button title={left ? t('Continue from step {n}', { n: left.i + 1 }) : t('Start')} big style={{ flex: 1 }} onPress={left ? () => setGoing(true) : start} />
          </>
        ) : (
          <>
            {i > 0 && <Button title={t('Back')} kind="ghost" big onPress={back} style={{ paddingHorizontal: 22 }} />}
            <Button title={label} big kind={waitFor ? 'ghost' : 'primary'} style={{ flex: 1 }} onPress={next} />
          </>
        )}
      </View>
    </View>
  );
}

const pickOne = (x: Record<string, number>, k: string) => ({ [k]: x[k] });
const mmss = (x: number) => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
/** "2" or "300 g": the amount without the name, for a line that already names the ingredient. */
const amountOnly = (id: string, q: number, units: 'metric' | 'imperial') => {
  const m = amountText(id, q, units).match(/^(?:\d[\d.]*[½¼¾⅓⅔]?|[½¼¾⅓⅔])(?: (?:g|kg|lb|oz)\b)?/);
  return m ? m[0] : fmt(q);
};

function StepBody({ m, x, units, many }: { m: PrepMeal; x: PrepText; units: 'metric' | 'imperial'; many: boolean }) {
  const r = recipe(m.r)!;
  return (
    <>
      <View style={s.stepHead}>
        <Photo r={r} style={s.stepPhoto} />
        <View style={{ flex: 1, gap: 2 }}>
          {many && <Text style={s.kicker}>{short(m.r)}</Text>}
          <Text style={s.stepTitle}>{t(x[0])}</Text>
        </View>
      </View>
      <T style={s.text}>{fillText(t(x[1]), m, units)}</T>
      {!!x[2] && m.s >= 4 && <Muted style={{ fontSize: 14, lineHeight: 20 }}>{t(x[2])}</Muted>}
    </>
  );
}

function Note({ icon, children }: { icon: keyof typeof Ionicons.glyphMap; children: ReactNode }) {
  return <View style={s.note}><Ionicons name={icon} size={20} color={C.leaf} /><Text style={s.noteText}>{children}</Text></View>;
}
const fahrenheit = (c: number) => Math.round((c * 1.8 + 32) / 25) * 25;
const OvenNote = ({ deg }: { deg: number }) => <Note icon="flame-outline">{t('Heat the oven to {c}°C ({f}°F).', { c: deg, f: fahrenheit(deg) })}</Note>;

function Check({ on, onPress, title, small, children }: { on: boolean; onPress: () => void; title: string; small?: boolean; children?: ReactNode }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={onPress} style={[s.check, small && { paddingVertical: 8 }]}>
      <View style={[s.box, on && s.boxOn]}>{on && <Ionicons name="checkmark" size={15} color="#fff" />}</View>
      <View style={[{ flex: 1, gap: 3 }, on && { opacity: 0.45 }]}>
        <Text style={small ? s.checkSmall : s.checkTitle}>{title}</Text>
        {children}
      </View>
    </Pressable>
  );
}

/** The whole session on one screen, before starting. */
function Overview({ plan, meals, sorted, people }: { plan: PrepPlan; meals: PrepMeal[]; sorted: ReturnType<typeof sortMeals>; people: number }) {
  const rows: { title: string; sub: string; mins: number }[] = [];
  const cook = plan.steps.filter((x) => x.k === 'cook');
  const chop = plan.steps.find((x) => x.k === 'chop');
  const before = plan.steps.filter((x) => x.k === 'mix' || x.k === 'meat');
  const cuts = before.flatMap((x) => (x.k === 'meat' ? [PREP_TRACKS[x.r].meat![1]] : []));
  const meat = cuts.length ? t(cuts.every((x) => x.includes('{chicken_')) ? 'the chicken' : 'the meat') : '';
  if (chop) {
    rows.push({
      title: t('Chop everything'),
      sub: meat ? t('All the vegetables, then {meat}', { meat }) : before.length ? t('All the vegetables, then mix the sauce') : t('All the vegetables, once'),
      mins: chop.mins + before.reduce((a, x) => a + x.mins, 0),
    });
  } else if (before.length) rows.push({ title: meat ? t('Get {meat} ready', { meat }) : t('Mix the sauce'), sub: '', mins: before.reduce((a, x) => a + x.mins, 0) });
  const rice = plan.steps.some((x) => x.k === 'rice'), early = plan.steps.some((x) => x.k === 'setout' && x.rice) || (rice && plan.steps.findIndex((x) => x.k === 'rice') < plan.steps.findIndex((x) => x.k === 'cook'));
  const rounds = plan.rounds.length > 1;
  if (rounds) {
    // Two rounds: just the big picture, or this list would get endless.
    const [a, b] = plan.rounds;
    rows.push({ title: t('Cook the first round'), sub: cap(list(a.of.map(short))), mins: a.to - a.from });
    rows.push({ title: t('Box up the first round'), sub: t('And wash the pans'), mins: b.from - a.to });
    rows.push({ title: t('Cook the second round'), sub: cap(list(b.of.map(short))), mins: b.to - b.from });
  } else if (early) rows.push({ title: t('Start the rice'), sub: t('And set out cans and spices'), mins: 8 });
  else rows.push({ title: t('Set out cans and spices'), sub: rice ? t('The rice goes on a bit later') : '', mins: 5 });
  // Coming back to several meals in a row is one line: "Finish the chili and butter chicken".
  let prevBack: { ids: string[]; row: { title: string; sub: string; mins: number } } | null = null;
  if (!rounds) cook.forEach((x) => {
    const b = PREP_TRACKS[x.r].blocks[x.block];
    const busy = meals.filter((m) => m.r !== x.r && cook.some((y) => y.r === m.r && y.at < x.at) && cook.some((y) => y.r === m.r && y.at > x.at)).map((m) => short(m.r));
    // Half way: something goes in, and then it cooks on.
    if (x.back && x.block < PREP_TRACKS[x.r].blocks.length - 1) {
      prevBack = null;
      rows.push({ title: t('Back to the {meal}', { meal: short(x.r) }), sub: t('Add the next ingredients'), mins: x.mins });
      return;
    }
    if (x.back) {
      if (prevBack) { prevBack.row.mins += x.mins; if (!prevBack.ids.includes(x.r)) prevBack.ids.push(x.r); prevBack.row.title = t('Finish the {meals}', { meals: prevBack.ids.map(short).join(t(' and ')) }); return; }
      const row = { title: t('Finish the {meals}', { meals: short(x.r) }), sub: '', mins: x.mins };
      prevBack = { ids: [x.r], row };
      rows.push(row);
      return;
    }
    prevBack = null;
    rows.push({
      title: t(PREP_TRACKS[x.r].in === 'bowl' ? 'Mix the {meal}' : b.wait ? 'Start the {meal}' : 'Cook the {meal}', { meal: short(x.r) }),
      sub: busy.length ? t('While you wait for the {meals}', { meals: busy.join(t(' and ')) }) : b.wait ? t('Then it cooks by itself for a while') : '',
      mins: x.mins,
    });
  });
  const boxes = meals.reduce((a, m) => a + m.s, 0);
  const store = boxPlan(meals, people);
  const freezer = store.reduce((a, b) => a + b.freezer, 0);
  rows.push({
    title: t('Pack your boxes'),
    sub: freezer ? t('{n} boxes, {f} of them for the freezer', { n: boxes, f: freezer }) : tn(boxes, '{n} box for the days ahead', '{n} boxes for the days ahead'),
    mins: 10,
  });
  // Two rounds use the same pots and pans, so count the round that needs the most.
  const most = (n: (m: PrepMeal) => number) => Math.max(...plan.rounds.map((x) => meals.filter((m) => x.of.includes(m.r)).reduce((a, m) => a + n(m), 0)));
  const has = (k: 'pot' | 'pan') => most((m) => Number(PREP_TRACKS[m.r].in === k && !PREP_TRACKS[m.r].panNote));
  const pots = has('pot'), pans = has('pan'), trays = Math.max(...meals.map((m) => (PREP_TRACKS[m.r].in === 'tray' ? PREP_TRACKS[m.r].trays || (m.s >= 4 ? 2 : 1) : 0)));
  const things = (m: PrepMeal) => { const tr = PREP_TRACKS[m.r]; return [...(tr.in === 'dish' ? ['a baking dish'] : []), ...(tr.panNote ? ['an oven-safe pan'] : []), ...(tr.also || [])]; };
  const also = [...new Set(meals.flatMap(things))].map((x) => { const n = most((m) => Number(things(m).includes(x))); return n > 1 ? t('{thing} ({n} of them)', { thing: t(x), n }) : t(x); });
  const need = [
    pots && tn(pots, '{n} large pot', '{n} large pots'), pans && tn(pans, '{n} large frying pan with a lid', '{n} large frying pans with lids'),
    rice && t('a pot for the rice'), trays && tn(trays, '{n} oven tray', '{n} oven trays'), ...also, tn(boxes, '{n} box', '{n} boxes'),
  ].filter(Boolean).join(t(', '));
  return (
    <>
      <View style={{ gap: 2 }}>
        <Text style={s.title}>{t('About {time}', { time: timeText(planMinutes(plan)) })}</Text>
        <Muted>{t('One recipe for the {meals}. Go at your own pace, the timers keep up.', { meals: list(meals.map((m) => short(m.r))) })}</Muted>
      </View>
      <View style={s.card}>
        {rows.map((x, k) => (
          <View key={k} style={[s.row, k > 0 && s.rowLine]}>
            <View style={s.num}><Text style={s.numText}>{k + 1}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={s.rowTitle}>{x.title}</Text>
              {!!x.sub && <Muted>{x.sub}</Muted>}
            </View>
            <Muted>{timeText(x.mins)}</Muted>
          </View>
        ))}
      </View>
      <Muted style={{ fontSize: 14, lineHeight: 20 }}><Text style={{ fontFamily: F.semibold, color: C.ink }}>{t('You’ll need:')} </Text>{need}</Muted>
      {store.filter((b) => b.spare > 0).map((b) => (
        <Muted key={b.r} style={{ fontSize: 14, lineHeight: 20 }}>{tn(b.spare, '{meal}: {n} box won’t keep long enough. Eat it the same day, or lower the servings on My meals.', '{meal}: {n} boxes won’t keep long enough. Eat them the same day, or lower the servings on My meals.', { meal: cap(short(b.r)) })}</Muted>
      ))}
      <LeftOut sorted={sorted} />
    </>
  );
}

/** Meals from My meals that aren't part of this, and why. They keep their own Cook button. */
function LeftOut({ sorted: { fresh, big, extra } }: { sorted: ReturnType<typeof sortMeals> }) {
  const names = (x: string[]) => list(x.map((id) => rName(recipe(id)!)));
  const lines = [
    fresh.length ? t('Best cooked fresh, from My meals: {meals}.', { meals: names(fresh) }) : '',
    ...big.map((id) => t('{meal}: up to {n} servings fit in one go. Lower it on My meals to include it.', { meal: rName(recipe(id)!), n: PREP_TRACKS[id].max })),
    extra.length ? t('4 dinners is the most for one go. Cook these another time: {meals}.', { meals: names(extra) }) : '',
  ].filter(Boolean);
  return <>{lines.map((x) => <Muted key={x} style={{ fontSize: 14, lineHeight: 20 }}>{x}</Muted>)}</>;
}

function Pack({ meals, boxed, people, at, units }: { meals: PrepMeal[]; /** already in their boxes */ boxed: string[]; people: number; at: number; units: 'metric' | 'imperial' }) {
  const total = meals.reduce((a, m) => a + m.s, 0);
  const rows = boxPlan(meals, people).map((b) => ({ ...b, f: prepFact(b.r)! })).sort((a, b) => a.f.days - b.f.days);
  const first = rows.length > 1 && rows[0].f.days < rows[rows.length - 1].f.days && rows[0].fridge > 0;
  return (
    <>
      <Text style={s.title}>{tn(total, 'Pack {n} box', 'Pack {n} boxes')}</Text>
      {rows.map((b, k) => (
        <View key={b.r} style={s.packCard}>
          <View style={s.stepHead}>
            <Photo r={recipe(b.r)!} style={s.packPhoto} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.rowTitle}>{rName(recipe(b.r)!)}</Text>
              {b.fridge > 0 && <T>{tn(b.fridge, '{n} box in the fridge', '{n} boxes in the fridge')} · <Text style={{ fontFamily: F.semibold }}>{t(first && k === 0 ? 'eat first, by {day}' : 'eat by {day}', { day: eatBy(at, b.f.days) })}</Text></T>}
              {b.freezer > 0 && <T>{tn(b.freezer, '{n} box in the freezer', '{n} boxes in the freezer')} · {t('up to {n} months', { n: b.f.freeze })}</T>}
              {b.spare > 0 && <T style={{ color: C.warn }}>{tn(b.spare, '{n} more: share it or eat it today, it won’t keep long enough', '{n} more: share them or eat them today, they won’t keep long enough')}</T>}
            </View>
          </View>
          {!!PREP_TRACKS[b.r].pack && !boxed.includes(b.r) && <T>{fillText(t(PREP_TRACKS[b.r].pack!), meals.find((m) => m.r === b.r)!, units)}</T>}
          <Muted style={{ fontSize: 14, lineHeight: 20 }}><Text style={{ fontFamily: F.semibold, color: C.ink }}>{t('When you eat it:')} </Text>{t(PREP_TRACKS[b.r].serve)}</Muted>
        </View>
      ))}
      <View style={{ gap: 10 }}>
        {meals.some((m) => PREP_TRACKS[m.r].rice && !boxed.includes(m.r)) && <Tip icon="restaurant-outline">{t('The rice goes in the same box as its meal.')}</Tip>}
        <Tip icon="time-outline">{t('Fill the boxes no deeper than 5 cm (2 in). Lids on once they stop steaming, then into the fridge within 1 hour.')}</Tip>
        {rows.some((b) => b.f.heat !== 'cold') && <Tip icon="flame-outline">{t('Reheat only what you’ll eat, until steaming hot all the way through.')}</Tip>}
        {rows.some((b) => b.freezer > 0) && <Tip icon="snow-outline">{t('Freeze them once they’re cold. Move a box to the fridge the night before you want it.')}</Tip>}
      </View>
    </>
  );
}
const Tip = ({ icon, children }: { icon: keyof typeof Ionicons.glyphMap; children: ReactNode }) => (
  <View style={{ flexDirection: 'row', gap: 10 }}><Ionicons name={icon} size={18} color={C.leaf} style={{ marginTop: 1 }} /><T style={{ flex: 1 }}>{children}</T></View>
);

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10 },
  barText: { fontFamily: F.display, fontSize: 17, color: C.ink },
  exit: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 99, paddingVertical: 8, paddingHorizontal: 14 },
  exitText: { fontFamily: F.semibold, fontSize: 14, color: C.ink },
  prog: { height: 5, borderRadius: 9, marginHorizontal: 16, backgroundColor: C.line, overflow: 'hidden' },
  progOn: { height: 5, borderRadius: 9, backgroundColor: C.leaf },
  timers: { paddingHorizontal: 16, paddingTop: 12, gap: 8 },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.leafSoft, borderRadius: 12, paddingVertical: 9, paddingHorizontal: 12 },
  timerOver: { backgroundColor: C.warn },
  timerName: { fontFamily: F.semibold, fontSize: 14, color: C.ink },
  timerText: { fontFamily: F.body, fontSize: 13, lineHeight: 17, color: C.muted },
  clock: { fontFamily: F.semibold, fontSize: 17, color: C.leaf, fontVariant: ['tabular-nums'] },
  ok: { backgroundColor: '#fff', borderRadius: 99, paddingVertical: 6, paddingHorizontal: 14 },
  okText: { fontFamily: F.semibold, fontSize: 14, color: C.warn },
  body: { padding: 16, paddingTop: 18, gap: 14, paddingBottom: 32 },
  title: { fontFamily: F.display, fontSize: 26, lineHeight: 32, color: C.ink },
  kicker: { fontFamily: F.semibold, fontSize: 12, letterSpacing: ls(0.8), textTransform: 'uppercase', color: C.leaf },
  text: { fontSize: 19, lineHeight: 28 },
  bigClock: { fontFamily: F.displayBold, fontSize: 56, color: C.leaf, fontVariant: ['tabular-nums'] },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepPhoto: { width: 60, height: 60, borderRadius: 12 },
  stepTitle: { fontFamily: F.display, fontSize: 24, lineHeight: 29, color: C.ink },
  note: { flexDirection: 'row', gap: 10, backgroundColor: C.leafSoft, borderRadius: 12, padding: 12 },
  noteText: { flex: 1, fontFamily: F.body, fontSize: 15, lineHeight: 21, color: C.ink },
  timerBtn: { alignSelf: 'flex-start', backgroundColor: C.leafSoft, borderRadius: 99, paddingVertical: 10, paddingHorizontal: 16 },
  timerBtnText: { fontFamily: F.semibold, color: C.leaf, fontSize: 15 },
  check: { flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: '#B7C4BC', alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: C.leaf, borderColor: C.leaf },
  checkTitle: { fontFamily: F.display, fontSize: 17, lineHeight: 23, color: C.ink },
  checkSmall: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.ink },
  use: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  useText: { fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.muted },
  tag: { fontFamily: F.medium, fontSize: 12, color: C.ink, backgroundColor: C.leafSoft, borderRadius: 7, paddingVertical: 2, paddingHorizontal: 7, overflow: 'hidden' },
  card: { backgroundColor: C.surface, borderRadius: 14, paddingHorizontal: 14, ...shadow },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rowLine: { borderTopWidth: 1, borderTopColor: C.line },
  num: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.leafSoft, alignItems: 'center', justifyContent: 'center' },
  numText: { fontFamily: F.semibold, fontSize: 14, color: C.leaf },
  rowTitle: { fontFamily: F.display, fontSize: 16, lineHeight: 21, color: C.ink },
  packCard: { backgroundColor: C.surface, borderRadius: 14, padding: 12, gap: 10, ...shadow },
  packPhoto: { width: 64, height: 64, borderRadius: 11 },
  nav: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.line },
});
