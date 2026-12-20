// Advanced (Mealset Pro): for people who track what they eat and want variety.
// A calm list: every card is off (or "Any") until turned on, and opens when tapped.
// Reachable any time from Settings, and from the totals line on My meals.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EQUIPMENT, RECIPES } from '../data/recipes';
import { track } from '../lib/analytics';
import {
  DAY_SHARE, DEFAULT_PORTION, DEFAULT_TARGETS, DEFAULT_VARIETY, estimateTargets, fits,
  NUTRITION_SLIDERS, nutGet, nutSet, nutText, nutWord,
} from '../lib/logic';
import { usePro } from '../lib/premium';
import { useStore } from '../lib/store';
import type { Portion, Prefs, Targets, Variety } from '../lib/types';
import { setWeeklyReminder } from '../lib/weekly';
import { Button, Chip, Stepper, T, tap } from '../ui/kit';
import { Chips, Segments, Sub, toggle, type IconName } from '../ui/SettingsKit';
import { Slider } from '../ui/Slider';
import { C, F, shadow } from '../ui/theme';

/** A card that shows one line until it is opened (tap) or switched on. */
function Row({ icon, title, summary, open, onPress, sw, children }: {
  icon: IconName; title: string; summary: string; open: boolean; onPress: () => void;
  sw?: { value: boolean; onChange: (v: boolean) => void }; children?: ReactNode;
}) {
  return (
    <View style={s.card}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => { tap(); onPress(); }} style={s.head}>
        <View style={s.icon}><Ionicons name={icon} size={18} color={C.leaf} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.title} accessibilityRole="header">{title}</Text>
          <Text style={s.summary} numberOfLines={2}>{summary}</Text>
        </View>
        {sw ? (
          <Switch value={sw.value} onValueChange={sw.onChange} trackColor={{ true: C.leaf, false: C.line }} accessibilityLabel={title} />
        ) : (
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={C.muted} />
        )}
      </Pressable>
      {open && children}
    </View>
  );
}

/** A number with − and + in fixed steps (calories by 50, grams by 5...). */
function Num({ value, step, min, max, unit, onChange }: { value: number; step: number; min: number; max: number; unit: string; onChange: (v: number) => void }) {
  return (
    <Stepper value={Math.round(value / step)} min={Math.round(min / step)} max={Math.round(max / step)} label={`${value.toLocaleString()}${unit}`} onChange={(k) => onChange(k * step)} />
  );
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={s.line}>
      <Text style={s.lineLabel}>{label}</Text>
      {children}
    </View>
  );
}

const daysText = (d: number) => (d === 0 ? 'any time' : d === 7 ? '1 week' : d === 14 ? '2 weeks' : d === 30 ? '1 month' : `${d} days`);

export default function Advanced() {
  const { state, update } = useStore();
  const { live, pro, need } = usePro();
  const insets = useSafeAreaInsets();
  const locked = live && !pro;
  const [open, setOpen] = useState<string[]>([]);
  const flip = (k: string) => setOpen((o) => toggle(o, k));
  const show = (k: string) => setOpen((o) => (o.includes(k) ? o : [...o, k]));
  /** Free plan (once Pro is for sale): everything opens the paywall instead. */
  const gate = (fn: () => void) => () => { if (locked) { need('advanced'); return; } fn(); };

  const t: Targets = state.targets || DEFAULT_TARGETS;
  const v: Variety = state.variety || DEFAULT_VARIETY;
  const por: Portion = state.portion || DEFAULT_PORTION;
  const week = state.week || { on: false, n: 4, last: 0 };
  const setT = (patch: Partial<Targets>) => update((st) => ({ ...st, targets: { ...(st.targets || DEFAULT_TARGETS), ...patch } }));
  const setV = (patch: Partial<Variety>) => update((st) => ({ ...st, variety: { ...(st.variety || DEFAULT_VARIETY), ...patch } }));
  const setPor = (patch: Partial<Portion>) => update((st) => ({ ...st, portion: { ...(st.portion || DEFAULT_PORTION), ...patch } }));

  // Nutrition limits and Quick and easy live in the same preferences as Settings. Sliders save after a short pause.
  const [P, setP] = useState<Prefs>(state.prefs);
  const latest = useRef(P);
  const changed = useRef(false);
  const commit = () => { const p = latest.current; update((st) => ({ ...st, prefs: p })); };
  const first = useRef(true);
  useEffect(() => {
    latest.current = P;
    if (first.current) { first.current = false; return; }
    changed.current = true;
    const id = setTimeout(commit, 250);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [P]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (changed.current) commit(); }, []);
  const set = (patch: Partial<Prefs>) => setP((p) => ({ ...p, ...patch }));
  const fitCount = useMemo(() => RECIPES.filter((r) => fits(r, P)).length, [P]);

  // Plan my week (moved here from Settings).
  const [noReminder, setNoReminder] = useState(false);
  const setWeek = (on: boolean, n = week.n) => {
    if (on && !week.on && !need('week')) return;
    update((st) => ({ ...st, week: { on, n, last: on && !week.on ? Date.now() : (st.week?.last || 0) } }));
    if (on !== week.on) {
      track(on ? 'weekly_plan_on' : 'weekly_plan_off', { meals: n });
      setWeeklyReminder(on).then((ok) => setNoReminder(on && !ok));
    }
  };

  // "Work it out for me".
  const imperial = P.units === 'imperial';
  const [est, setEst] = useState<{ goal: 'lose' | 'keep' | 'gain'; active: 0 | 1 | 2; kg: number }>({ goal: 'keep', active: 1, kg: 70 });
  const guess = estimateTargets(est.goal, est.active, est.kg);
  const lb = Math.round(est.kg * 2.20462);

  const share = DAY_SHARE[t.meals];
  const perMeals = { kcal: Math.round((t.kcal * share) / 50) * 50, prot: Math.round((t.prot * share) / 5) * 5 };
  const limitsOn = NUTRITION_SLIDERS.filter((n) => P[n.k]);
  const varietyOn = [v.prot && `protein ${daysText(v.prot)}`, v.cui && `cuisine ${daysText(v.cui)}`, v.meal && `meal ${daysText(v.meal)}`].filter(Boolean) as string[];
  const quickOn = [P.maxT && `${P.maxT} min or less`, P.maxIng && `${P.maxIng} ingredients or fewer`].filter(Boolean) as string[];

  return (
    <View style={{ flex: 1, backgroundColor: C.surface }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 110 + insets.bottom }}>
        {locked ? (
          <View style={s.unlock}>
            <Text style={s.unlockTitle}>✦ Mealset Pro</Text>
            <Text style={s.unlockText}>Hit your calories and protein, keep meals varied, and get new meals every week.</Text>
            <Pressable accessibilityRole="button" onPress={() => { tap(); need('advanced'); }} style={({ pressed }) => [s.unlockBtn, pressed && { opacity: 0.8 }]}>
              <Text style={s.unlockBtnText}>Unlock Advanced</Text>
            </Pressable>
          </View>
        ) : (
          <Text style={s.intro}>For when you want more control. Everything here is off until you turn it on.</Text>
        )}

        <View style={[{ gap: 12 }, locked && { opacity: 0.5 }]}>
          <Row
            icon="locate" title="Daily targets" open={!locked && t.on && open.includes('targets')}
            summary={t.on ? `${t.kcal.toLocaleString()} kcal · ${t.prot}g protein a day` : 'Pick for me aims at your numbers'}
            onPress={gate(() => (t.on ? flip('targets') : (setT({ on: true }), show('targets'))))}
            sw={{ value: t.on && !locked, onChange: (on) => gate(() => { setT({ on }); if (on) show('targets'); track(on ? 'targets_on' : 'targets_off'); })() }}
          >
            <Line label="Calories"><Num value={t.kcal} step={50} min={1200} max={4500} unit=" kcal" onChange={(kcal) => setT({ kcal })} /></Line>
            <Line label="Protein"><Num value={t.prot} step={5} min={40} max={300} unit="g" onChange={(prot) => setT({ prot })} /></Line>
            {t.carb > 0 && <Line label="Carbs"><Num value={t.carb} step={5} min={20} max={500} unit="g" onChange={(carb) => setT({ carb })} /></Line>}
            {t.fat > 0 && <Line label="Fat"><Num value={t.fat} step={5} min={20} max={250} unit="g" onChange={(fat) => setT({ fat })} /></Line>}
            <View style={s.links}>
              <Chip label={t.carb ? '✓ Carbs' : '+ Carbs'} on={t.carb > 0} onPress={() => setT({ carb: t.carb ? 0 : 200 })} />
              <Chip label={t.fat ? '✓ Fat' : '+ Fat'} on={t.fat > 0} onPress={() => setT({ fat: t.fat ? 0 : 70 })} />
            </View>
            <Sub>Mealset meals a day</Sub>
            <Segments value={t.meals} onChange={(meals) => setT({ meals })} options={[[1, '1'], [2, '2'], [3, '3']]} />
            <Text style={s.note}>
              {t.meals === 3
                ? 'Your 3 meals cover the whole day.'
                : `Your ${t.meals === 1 ? 'meal aims' : `${t.meals} meals aim`} for about ${perMeals.kcal.toLocaleString()} kcal and ${perMeals.prot}g protein. The rest is for breakfast and snacks.`}
            </Text>
            {!open.includes('estimate') ? (
              <Pressable hitSlop={8} accessibilityRole="button" onPress={() => { tap(); show('estimate'); }}>
                <Text style={s.link}>Work it out for me</Text>
              </Pressable>
            ) : (
              <View style={s.estimate}>
                <Text style={s.estTitle}>Work it out for me</Text>
                <Sub>Your goal</Sub>
                <Segments value={est.goal} onChange={(goal) => setEst({ ...est, goal })} options={[['lose', 'Lose weight'], ['keep', 'Stay the same'], ['gain', 'Build muscle']]} />
                <Sub>How active are you?</Sub>
                <Segments value={est.active} onChange={(active) => setEst({ ...est, active })} options={[[0, 'Not much'], [1, 'Some'], [2, 'Very']]} />
                <Sub>Your weight</Sub>
                <View style={s.rowL}>
                  {imperial
                    ? <Num value={lb} step={2} min={80} max={500} unit=" lb" onChange={(x) => setEst({ ...est, kg: x / 2.20462 })} />
                    : <Num value={Math.round(est.kg)} step={1} min={35} max={230} unit=" kg" onChange={(kg) => setEst({ ...est, kg })} />}
                </View>
                <View style={s.result}>
                  <T style={{ fontSize: 14 }}>About <Text style={s.bold}>{guess.kcal.toLocaleString()} kcal</Text> and <Text style={s.bold}>{guess.prot}g protein</Text> a day.</T>
                </View>
                <Button title="Use these" onPress={() => { setT({ kcal: guess.kcal, prot: guess.prot }); setOpen((o) => o.filter((x) => x !== 'estimate')); track('targets_estimated', { goal: est.goal, active: est.active }); }} />
                <Text style={s.note}>A rough guide, not medical advice. You can change the numbers any time.</Text>
              </View>
            )}
          </Row>

          <Row
            icon="nutrition" title="Limits per meal" open={!locked && open.includes('limits')}
            summary={limitsOn.length ? limitsOn.map((n) => `${nutWord(n, nutGet(P, n))} ${n.name.toLowerCase()}`).join(', ') : 'Calories, protein, carbs, fat, fiber, sugar'}
            onPress={gate(() => flip('limits'))}
          >
            <Text style={s.note}>Per serving. Meals outside these are hidden. Slide to set a limit, or tick Any for none.</Text>
            {NUTRITION_SLIDERS.map((n) => {
              const any = !P[n.k];
              const val = any ? n.start : nutGet(P, n);
              return (
                <View key={n.k} style={{ gap: 2 }}>
                  <View style={s.levelHead}>
                    <Text style={s.nutName}>{n.name}</Text>
                    {any ? <Text style={s.nutOff}>No limit</Text> : (
                      <Text style={s.nutVal}><Text style={s.nutWord}>{nutWord(n, val)}</Text>  {nutText(n, val)}</Text>
                    )}
                    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: any }} hitSlop={8} style={s.anyBox}
                      onPress={() => { tap(); set({ [n.k]: any ? nutSet(n, n.start) : 0 }); }}>
                      <Ionicons name={any ? 'checkbox' : 'square-outline'} size={20} color={any ? C.leaf : C.muted} />
                      <Text style={s.anyText}>Any</Text>
                    </Pressable>
                  </View>
                  <Slider label={n.name} value={val} min={n.min} max={n.max} step={n.step} disabled={any} onChange={(x) => set({ [n.k]: nutSet(n, x) })} />
                </View>
              );
            })}
          </Row>

          <Row
            icon="repeat" title="Variety" open={!locked && open.includes('variety')}
            summary={varietyOn.length ? `Same ${varietyOn.join(', ')} apart` : 'No repeats within days you choose'}
            onPress={gate(() => flip('variety'))}
          >
            <Text style={s.note}>Pick for me, Swap and Plan my week follow this.</Text>
            <Sub>Same protein again after</Sub>
            <Segments value={v.prot} onChange={(prot) => setV({ prot })} options={[[0, 'Any time'], [2, '2 days'], [3, '3 days'], [5, '5 days']]} />
            <Sub>Same cuisine again after</Sub>
            <Segments value={v.cui} onChange={(cui) => setV({ cui })} options={[[0, 'Any time'], [2, '2 days'], [3, '3 days'], [5, '5 days']]} />
            <Sub>Same meal again after</Sub>
            <Segments value={v.meal} onChange={(meal) => setV({ meal })} options={[[0, 'Any time'], [7, '1 week'], [14, '2 weeks'], [30, '1 month']]} />
          </Row>

          <Row
            icon="restaurant" title="My portion" open={!locked && por.on && open.includes('portion')}
            summary={por.on ? `Sized to your ${por.by === 'prot' ? 'protein' : 'calorie'} target` : 'Your serving sized to your protein or calories'}
            onPress={gate(() => (por.on ? flip('portion') : (setPor({ on: true }), t.on || setT({ on: true }), show('portion'))))}
            sw={{ value: por.on && !locked, onChange: (on) => gate(() => { setPor({ on }); if (on) { if (!t.on) setT({ on: true }); show('portion'); } track(on ? 'portion_on' : 'portion_off'); })() }}
          >
            <Sub>Size my serving to hit</Sub>
            <Segments value={por.by} onChange={(by) => setPor({ by })} options={[['prot', 'My protein'], ['kcal', 'My calories']]} />
            <Text style={s.note}>Your own serving grows or shrinks (half to double) to match your Daily targets. Everyone else gets a normal serving. The grocery list and cooking steps include it.</Text>
          </Row>

          <Row
            icon="calendar" title="Plan my week" open={!locked && week.on}
            summary={week.on ? `${week.n} new meals every Sunday` : 'New meals every Sunday'}
            onPress={gate(() => setWeek(!week.on))}
            sw={{ value: week.on && !locked, onChange: (on) => gate(() => setWeek(on))() }}
          >
            <Text style={s.note}>Meals you haven’t cooked stay. We add new ones up to this number and remind you to shop.</Text>
            <View style={s.rowL}>
              <Stepper value={week.n} min={1} max={10} label={`${week.n} meals a week`} onChange={(n) => setWeek(true, n)} />
            </View>
            {noReminder && <Text style={s.noteGreen}>Reminders are off for Mealset in your iPhone Settings, so we’ll just plan your meals.</Text>}
          </Row>

          <Row
            icon="timer" title="Quick and easy" open={!locked && open.includes('quick')}
            summary={quickOn.length ? quickOn.join(', ') : 'Any time, any number of ingredients'}
            onPress={gate(() => flip('quick'))}
          >
            <Sub>Time to cook</Sub>
            <Segments value={P.maxT} onChange={(x) => set({ maxT: x })} options={[[0, 'Any'], [20, '20 min'], [30, '30 min'], [45, '45 min']]} />
            <Sub>Ingredients to buy</Sub>
            <Segments value={P.maxIng} onChange={(x) => set({ maxIng: x })} options={[[0, 'Any'], [5, '5 or fewer'], [7, '7 or fewer']]} />
            <Sub>My kitchen has</Sub>
            <Chips>{EQUIPMENT.map((e) => <Chip key={e} label={e} on={P.eq.includes(e)} onPress={() => set({ eq: toggle(P.eq, e) })} />)}</Chips>
          </Row>
        </View>
      </ScrollView>

      <View style={[s.bar, { paddingBottom: 12 + insets.bottom }]}>
        <Text style={[s.count, fitCount === 0 && { color: C.warn }]}>
          {fitCount === 0 ? 'No recipes fit. Try loosening a limit.' : `${fitCount} of ${RECIPES.length} recipes fit you`}
        </Text>
        <Button title="Done" big onPress={() => { tap(); router.back(); }} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  intro: { fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.muted, paddingHorizontal: 4 },
  card: { backgroundColor: C.bg, borderRadius: 18, padding: 14, gap: 12, ...shadow },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.leafSoft, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: F.display, fontSize: 17, lineHeight: 21, color: C.ink },
  summary: { fontFamily: F.body, fontSize: 13, lineHeight: 17, color: C.muted, marginTop: 1 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lineLabel: { fontFamily: F.semibold, fontSize: 15, color: C.ink },
  links: { flexDirection: 'row', gap: 8 },
  link: { fontFamily: F.semibold, fontSize: 14, color: C.leaf },
  note: { fontFamily: F.body, fontSize: 12.5, lineHeight: 17, color: C.muted },
  noteGreen: { fontFamily: F.body, fontSize: 12, color: C.leaf },
  rowL: { flexDirection: 'row', alignItems: 'center' },
  estimate: { gap: 10, backgroundColor: C.surface, borderRadius: 14, padding: 12 },
  estTitle: { fontFamily: F.display, fontSize: 16, color: C.ink },
  result: { backgroundColor: C.leafSoft, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12 },
  bold: { fontFamily: F.semibold },
  levelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nutName: { flex: 1, fontFamily: F.semibold, fontSize: 15, color: C.ink },
  nutOff: { fontFamily: F.body, fontSize: 13, color: C.muted },
  nutVal: { fontFamily: F.body, fontSize: 13, color: C.ink },
  nutWord: { fontFamily: F.semibold, color: C.leaf },
  anyBox: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 12 },
  anyText: { fontFamily: F.medium, fontSize: 13, color: C.ink },
  unlock: { backgroundColor: C.leaf, borderRadius: 18, padding: 16, gap: 10 },
  unlockTitle: { fontFamily: F.display, fontSize: 19, color: C.leafInk },
  unlockText: { fontFamily: F.body, fontSize: 14, lineHeight: 20, color: '#DFF5E7' },
  unlockBtn: { backgroundColor: C.bg, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  unlockBtnText: { fontFamily: F.semibold, fontSize: 16, color: C.leaf },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: 8, paddingHorizontal: 16, paddingTop: 10, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line },
  count: { fontFamily: F.medium, fontSize: 13, color: C.muted, textAlign: 'center' },
});
