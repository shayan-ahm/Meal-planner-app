// Cook mode: one big step at a time, with the ingredients each step needs and one-tap timers.
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { track } from '../../lib/analytics';
import { ingredientLine, recipe, rName, stepIngredients, stepMinutes, stepText, stepTitle, tipOf } from '../../lib/logic';
import { actions, useStore } from '../../lib/store';
import { Button, ChefTip, H3, Muted, T, tap } from '../../ui/kit';
import { C, F, ls, RTL } from '../../ui/theme';
import { t, tn } from '../../i18n';

const clock = () => Date.now();
const beep = require('../../../assets/sounds/timer.wav');

export default function Cook() {
  useKeepAwake();
  const { id, s: sParam } = useLocalSearchParams<{ id: string; s?: string }>();
  const r = recipe(String(id));
  const { state, update } = useStore();
  const entry = state.plan.find((p) => p.r === id);
  const serv = Number(sParam) || entry?.s || state.hh;
  const units = state.prefs.units;
  const insets = useSafeAreaInsets();
  const [i, setI] = useState(0);
  const [got, setGot] = useState<Record<number, boolean>>({});
  const [showAll, setShowAll] = useState(false);
  // One timer per step, so the rice keeps counting while something else is timed: step -> when it ends.
  const [timers, setTimers] = useState<Record<number, number>>({});
  const [now, setNow] = useState(0);
  const rang = useRef(new Set<number>());
  const player = useAudioPlayer(beep);

  useEffect(() => { setAudioModeAsync({ playsInSilentMode: true }).catch(() => {}); }, []);
  useEffect(() => {
    if (!Object.keys(timers).length) return;
    const t = setInterval(() => setNow(clock()), 500);
    return () => clearInterval(t);
  }, [timers]);
  const left = (end: number) => Math.max(0, Math.round((end - now) / 1000));
  // The end times of timers that are up; each one rings once.
  const up = Object.values(timers).filter((end) => !left(end)).join();
  useEffect(() => {
    const fresh = up ? up.split(',').map(Number).filter((end) => !rang.current.has(end)) : [];
    if (fresh.length) {
      fresh.forEach((end) => rang.current.add(end));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      Vibration.vibrate([0, 300, 150, 300]);
      try { player.seekTo(0); player.play(); } catch {}
    }
  }, [up, player]);

  if (!r) return <View style={{ padding: 24 }}><T>{t('Recipe not found.')}</T></View>;
  const total = r.s.length + 1; // step 0 is "gather your ingredients"
  const rating = i === total; // the screen after the last step
  const stars = state.reviews[r.id]?.stars || 0;

  const startTimer = (mins: number) => { tap(); track('timer_started', { recipe: r.id, minutes: mins }); const t = clock(); setNow(t); setTimers((x) => ({ ...x, [i]: t + mins * 60000 })); };
  const stopTimer = (step: number) => { tap(); if (!left(timers[step])) player.pause(); setTimers(({ [step]: _, ...x }) => x); };
  const finish = () => {
    if (entry) update(actions.markCooked(r.id));
    update(actions.countCook(r.id));
    track('cook_finished', { recipe: r.id, in_plan: !!entry, servings: serv, steps: r.s.length, meals_cooked_total: (state.cooks || 0) + 1 });
    setI(total);
  };

  // Leave cook mode at any step. Falls back to My meals if there's no screen to go back to.
  const exit = () => {
    tap();
    if (!rating) track('cook_exited_early', { recipe: r.id, step: i, of: r.s.length });
    setTimers({});
    try { player.pause(); } catch {}
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  let body;
  if (i === 0) {
    body = (
      <>
        <Text style={s.stepNo}>{t('Get ready')} · {tn(serv, '{n} serving', '{n} servings')}</Text>
        <Text style={[s.stepText, { fontSize: 24 }]}>{t('Gather your ingredients')}</Text>
        <ChefTip text={tipOf(r)} />
        <View>
          {r.i.map(([iid, q], k) => (
            <Pressable key={iid} accessibilityRole="checkbox" accessibilityState={{ checked: !!got[k] }} onPress={() => { tap(); setGot({ ...got, [k]: !got[k] }); }} style={s.ing}>
              <View style={[s.box, got[k] && s.boxOn]}>{got[k] && <Text style={s.tick}>✓</Text>}</View>
              <T style={[{ flex: 1 }, got[k] && { color: C.muted, textDecorationLine: 'line-through' }]}>{ingredientLine(iid, q, serv, units)}</T>
            </Pressable>
          ))}
        </View>
      </>
    );
  } else if (rating) {
    body = (
      <>
        <Text style={s.stepNo}>{t('Done')}</Text>
        <Text style={s.stepText}>{t('Enjoy your meal! How was it?')}</Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} hitSlop={4} accessibilityLabel={tn(n, '{n} star', '{n} stars')} onPress={() => { tap(); track('recipe_rated', { recipe: r.id, stars: n, from: 'cook' }); update(actions.rate(r.id, n)); }}>
              <Text style={[s.star, n <= stars && { color: C.star }]}>★</Text>
            </Pressable>
          ))}
        </View>
        <Button
          title={state.favs.includes(r.id) ? '♥  ' + t('In your favourites') : '♡  ' + t('Add to favourites')}
          kind="ghost"
          onPress={() => { track('favourite_toggled', { recipe: r.id, on: !state.favs.includes(r.id), from: 'cook' }); update(actions.toggleFav(r.id)); }}
        />
        <Muted>{t('Favourites are easy to find again under Favourites in Recipes.')}</Muted>
        {entry && <Muted>{t('Marked as cooked, so it’s off your grocery list.')}</Muted>}
      </>
    );
  } else {
    const st = r.s[i - 1];
    const used = stepIngredients(r, st, serv, units);
    const mins = stepMinutes(st);
    body = (
      <>
        <Text style={s.stepNo}>{t('Step {n} of {total}', { n: i, total: r.s.length })}{stepTitle(r, i - 1) ? ` · ${stepTitle(r, i - 1)}` : ''}</Text>
        <Text style={s.stepText}>{stepText(r, i - 1, serv)}</Text>
        {used.length > 0 && <View style={s.chips}>{used.map((u) => <Text key={u} style={s.chip}>{u}</Text>)}</View>}
        {mins > 0 && !left(timers[i] || 0) && <Pressable style={s.timerBtn} onPress={() => startTimer(mins)}><Text style={s.timerBtnText}>⏱  {t('Start {n} min timer', { n: mins })}</Text></Pressable>}
        <Pressable onPress={() => setShowAll(!showAll)}><Muted>{showAll ? '▾' : RTL ? '◂' : '▸'} {t('All ingredients')}</Muted></Pressable>
        {showAll && r.i.map(([iid, q]) => <Muted key={iid}>• {ingredientLine(iid, q, serv, units)}</Muted>)}
      </>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }}>
      <View style={s.bar}>
        <View style={{ flex: 1 }}>
          <Muted>{t('Cooking')}</Muted>
          <H3 numberOfLines={1}>{rName(r)}</H3>
        </View>
        <Pressable hitSlop={10} accessibilityRole="button" accessibilityLabel={t('Exit cooking')} onPress={exit} style={s.exit}>
          <Text style={s.exitText}>✕  {t('Exit')}</Text>
        </Pressable>
      </View>
      <View style={s.prog}>{Array.from({ length: total }, (_, k) => <View key={k} style={[s.progBar, k <= i && { backgroundColor: C.leaf }]} />)}</View>
      {/* Running timers, named after their step. Tap one to stop it. */}
      {Object.keys(timers).length > 0 && (
        <View style={s.timers}>
          {Object.entries(timers).sort((a, b) => a[1] - b[1]).map(([k, end]) => {
            const n = left(end), name = stepTitle(r, +k - 1) || t('Step {n} of {total}', { n: +k, total: r.s.length });
            return (
              <Pressable key={k} accessibilityRole="button" accessibilityLabel={`${t('Stop timer')}: ${name}`} onPress={() => stopTimer(+k)} style={[s.timer, !n && { backgroundColor: C.warn }]}>
                <Text style={[s.timerName, !n && { color: '#fff' }]} numberOfLines={1}>⏱ {name}</Text>
                <Text style={[s.timerText, !n && { color: '#fff' }]}>{n ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : t('Time’s up')}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      <ScrollView contentContainerStyle={s.body}>{body}</ScrollView>
      <View style={[s.nav, { paddingBottom: 12 + insets.bottom }]}>
        {rating ? (
          <Button title={t('Close')} big style={{ flex: 1 }} onPress={exit} />
        ) : (
          <>
            {i > 0 && <Button title={t('Back')} kind="ghost" big style={{ flex: 1 }} onPress={() => setI(i - 1)} />}
            <Button
              title={t(i === 0 ? 'Start cooking' : i === total - 1 ? 'Done, enjoy!' : 'Next step')}
              big
              style={{ flex: 1 }}
              onPress={() => (i === total - 1 ? finish() : setI(i + 1))}
            />
          </>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  exit: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 99, paddingVertical: 8, paddingHorizontal: 14 },
  exitText: { fontFamily: F.semibold, fontSize: 14, color: C.ink },
  timers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingTop: 12 },
  timer: { flexDirection: 'row', gap: 8, maxWidth: '100%', backgroundColor: C.leafSoft, borderRadius: 99, paddingVertical: 8, paddingHorizontal: 14 },
  timerName: { flexShrink: 1, fontFamily: F.medium, color: C.ink },
  timerText: { fontFamily: F.semibold, color: C.leaf, fontVariant: ['tabular-nums'] },
  prog: { flexDirection: 'row', gap: 4, paddingHorizontal: 16, paddingTop: 10 },
  progBar: { flex: 1, height: 4, borderRadius: 9, backgroundColor: C.line },
  body: { padding: 16, paddingTop: 24, gap: 16 },
  stepNo: { fontFamily: F.semibold, fontSize: 12, letterSpacing: ls(1), textTransform: 'uppercase', color: C.leaf },
  stepText: { fontFamily: F.display, fontSize: 26, lineHeight: 34, color: C.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { fontFamily: F.body, fontSize: 14, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 99, paddingVertical: 4, paddingHorizontal: 10, overflow: 'hidden', color: C.ink },
  timerBtn: { alignSelf: 'flex-start', backgroundColor: C.leafSoft, borderRadius: 99, paddingVertical: 10, paddingHorizontal: 16 },
  timerBtnText: { fontFamily: F.semibold, color: C.leaf, fontSize: 15 },
  ing: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: '#B7C4BC', alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: C.leaf, borderColor: C.leaf },
  tick: { color: '#fff', fontSize: 14, fontFamily: F.semibold, lineHeight: 16 },
  star: { fontSize: 40, color: C.line },
  nav: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.line },
});
