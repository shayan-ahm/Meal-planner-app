// Settings (file kept as preferences): a few friendly cards. Everything is optional; recipes and "Pick for me" follow it.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AVOID, CUISINES, EQUIPMENT, RECIPES } from '../data/recipes';
import { analyticsConfigured, track } from '../lib/analytics';
import { COVERED_BY_DIET, defaultPrefs, fits, keepTicks, NUTRITION_SLIDERS, nutGet, nutSet, nutText, nutWord } from '../lib/logic';
import { usePro } from '../lib/premium';
import { useStore } from '../lib/store';
import { setWeeklyReminder } from '../lib/weekly';
import type { Prefs } from '../lib/types';
import { Button, Chip, Stepper, servingsLabel, T, tap } from '../ui/kit';
import { DietPicker } from '../ui/DietPicker';
import { Slider } from '../ui/Slider';
import { C, F, shadow, ls } from '../ui/theme';
import { LANGS, locale, t, tn, type Lang } from '../i18n';
import { REVISION } from '../lib/revision';

type IconName = keyof typeof Ionicons.glyphMap;

function Card({ icon, title, hint, children }: { icon: IconName; title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={s.card}>
      <View style={s.cardHead}>
        <View style={s.icon}><Ionicons name={icon} size={18} color={C.leaf} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.cardTitle} accessibilityRole="header">{title}</Text>
          {!!hint && <Text style={s.hint}>{hint}</Text>}
        </View>
      </View>
      {children}
    </View>
  );
}

const Chips = ({ children }: { children: ReactNode }) => <View style={s.chips}>{children}</View>;
const Sub = ({ children }: { children: ReactNode }) => <Text style={s.sub}>{children}</Text>;

/** Two to five options side by side, one picked. */
function Segments<V extends string | number>({ value, options, onChange }: { value: V; options: [V, string][]; onChange: (v: V) => void }) {
  return (
    <View style={s.seg}>
      {options.map(([v, l]) => {
        const on = v === value;
        return (
          <Pressable key={String(v)} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { tap(); onChange(v); }} style={[s.segItem, on && s.segOn]}>
            <Text style={[s.segText, on && s.segTextOn]} numberOfLines={1}>{l}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
/** One leave-out list, most common first. */
const LEAVE_OUT = ['beef', 'pork', 'fish', 'shellfish', 'eggs', 'dairy', 'gluten', 'peanuts', 'treenuts', 'soy', 'sesame', 'mushrooms', 'spicy', 'cilantro', 'coconut', 'onion'];
const AVOID_ICON: Record<string, string> = {
  gluten: '🌾', dairy: '🥛', eggs: '🥚', peanuts: '🥜', treenuts: '🌰', soy: '🫘', sesame: '🌱', fish: '🐟', shellfish: '🦐',
  pork: '🐖', beef: '🐄', mushrooms: '🍄', spicy: '🌶️', cilantro: '🌿', coconut: '🥥', onion: '🧅',
};

/**
 * Also the first-launch welcome screen (welcome.tsx): same cards, a welcome line instead of Reset,
 * and Start instead of Done. Skip sits at the top of that screen.
 */
export default function Preferences({ welcome }: { welcome?: { onDone: () => void } } = {}) {
  const { state, update } = useStore();
  const { live, pro, need } = usePro();
  // Every change saves by itself (a short pause first, so dragging a slider stays smooth).
  const [P, setP] = useState<Prefs>(state.prefs);
  const [hh, setHh] = useState(state.hh);
  const [beforeReset, setBeforeReset] = useState<{ P: Prefs; hh: number } | null>(null);
  const changed = useRef(false);
  const latest = useRef({ P, hh });
  const commit = () => {
    const { P: p, hh: n } = latest.current;
    // Meals that were set for the old number of servings follow the new number; ones changed by hand stay.
    update((st) => keepTicks(st, { ...st, prefs: p, hh: n, plan: n !== st.hh ? st.plan.map((e) => (e.s === st.hh ? { ...e, s: n } : e)) : st.plan }));
  };
  const first = useRef(true);
  useEffect(() => {
    latest.current = { P, hh };
    if (first.current) { first.current = false; return; }
    changed.current = true;
    const id = setTimeout(commit, 250);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [P, hh]);
  // Leaving the screen saves straight away and notes what kind of choices were made (never the allergy list itself).
  useEffect(() => () => {
    if (!changed.current) return;
    commit();
    const { P: p, hh: n } = latest.current;
    track('preferences_saved', {
      diet: p.diet, units: p.units, people: n, avoid_count: p.avoid.length, goals_count: p.goals.length,
      max_time: p.maxT, max_calories: p.maxCal, cuisines_count: p.cui.length,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const reset = () => { tap(); setBeforeReset({ P, hh }); setP(defaultPrefs()); setHh(2); };
  const undoReset = () => { tap(); if (beforeReset) { setP(beforeReset.P); setHh(beforeReset.hh); } setBeforeReset(null); };
  const insets = useSafeAreaInsets();
  const stats = state.analytics !== false;
  const week = state.week || { on: false, n: 4, last: 0 };
  const [noReminder, setNoReminder] = useState(false);
  // Saved right away, like the Privacy switch.
  const setWeek = (on: boolean, n = week.n) => {
    if (on && !week.on && !need('week')) return;
    update((st) => ({ ...st, week: { on, n, last: on && !week.on ? Date.now() : (st.week?.last || 0) } }));
    if (on !== week.on) {
      track(on ? 'weekly_plan_on' : 'weekly_plan_off', { meals: n });
      setWeeklyReminder(on).then((ok) => setNoReminder(on && !ok));
    }
  };
  const set = (patch: Partial<Prefs>) => setP({ ...P, ...patch });
  const meals = RECIPES;
  const fitCount = useMemo(() => meals.filter((r) => fits(r, P)).length, [meals, P]);

  const covered = COVERED_BY_DIET[P.diet] || [];
  const avoidChip = ([k, l]: [string, string, string]) => (
    <Chip key={k} label={`${AVOID_ICON[k] || ''} ${t(l)}`.trim()} on={P.avoid.includes(k)} onPress={() => set({ avoid: toggle(P.avoid, k) })} />
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.surface }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 110 + insets.bottom }}>
        {welcome ? (
          <View style={{ gap: 4, paddingHorizontal: 4 }}>
            <Text style={s.welcomeTitle}>{t('Welcome to Mealset')}</Text>
            <Text style={s.introText}>{t('Set what you like, or skip. Everything is optional and you can change it any time in Settings.')}</Text>
          </View>
        ) : (
          <View style={s.intro}>
            <Text style={s.introText}>{t('These apply everywhere: the recipes you see, Pick for me and Plan my week. Everything is optional.')}</Text>
            <Pressable hitSlop={10} accessibilityRole="button" onPress={beforeReset ? undoReset : reset}>
              <Text style={s.reset}>{t(beforeReset ? 'Undo reset' : 'Reset')}</Text>
            </Pressable>
          </View>
        )}

        {live && <ProCard />}

        <Card icon="restaurant" title={t('Servings')} hint={t('How many servings to make of each meal. Recipes and your grocery list follow it.')}>
          <View style={s.row}>
            <Stepper value={hh} label={servingsLabel(hh)} onChange={setHh} />
          </View>
        </Card>

        <Card icon="leaf" title={t('Diet')} hint={t('Pick one. Keto or Low carb can go with any of them.')}>
          <DietPicker prefs={P} onChange={setP} />
        </Card>

        <Card icon="close-circle" title={t('Leave out')} hint={t('Allergies and foods you don’t eat. Meals with these are always hidden.')}>
          <Chips>{LEAVE_OUT.filter((k) => !covered.includes(k)).map((k) => avoidChip(AVOID.find((x) => x[0] === k)!))}</Chips>
        </Card>

        <Card icon="timer" title={t('Quick and easy')}>
          <Sub>{t('Time to cook')}</Sub>
          <Segments value={P.maxT} onChange={(v) => set({ maxT: v })} options={[[0, t('Any')], [20, t('{n} min', { n: 20 })], [30, t('{n} min', { n: 30 })], [45, t('{n} min', { n: 45 })]]} />
          <Sub>{t('Ingredients to buy')}</Sub>
          <Segments value={P.maxIng} onChange={(v) => set({ maxIng: v })} options={[[0, t('Any')], [5, t('{n} or fewer', { n: 5 })], [7, t('{n} or fewer', { n: 7 })]]} />
          <Sub>{t('My kitchen has')}</Sub>
          <Chips>{EQUIPMENT.map((e) => <Chip key={e} label={t(e)} on={P.eq.includes(e)} onPress={() => set({ eq: toggle(P.eq, e) })} />)}</Chips>
        </Card>

        <Card icon="nutrition" title={t('Nutrition')} hint={t(pro ? 'Per serving. Slide to set a limit, or tick Any for none.' : 'Set calories, protein, carbs, fat, fiber and sugar per serving.')}>
          {!pro && (
            <View style={s.row}>
              <Button title={t('Unlock with Pro')} kind="ghost" style={{ flex: 1 }} onPress={() => need('nutrition')} />
              {/* Limits set while on Pro stay until cleared (keto's and low carb's carb limit belongs to the Diet card). */}
              {NUTRITION_SLIDERS.some((n) => P[n.k] && !(n.k === 'maxCarb' && P.maxCarb <= 35)) && (
                <Button title={t('Clear limits')} kind="link" onPress={() => set(Object.fromEntries(NUTRITION_SLIDERS.filter((n) => !(n.k === 'maxCarb' && P.maxCarb <= 35)).map((n) => [n.k, 0])))} />
              )}
            </View>
          )}
          {pro && NUTRITION_SLIDERS.map((n) => {
            const any = !P[n.k];
            const v = any ? n.start : nutGet(P, n);
            return (
              <View key={n.k} style={s.nutRow}>
                <View style={s.levelHead}>
                  <Text style={s.nutName}>{t(n.name)}</Text>
                  {any ? <Text style={s.nutOff}>{t('No limit')}</Text> : (
                    <Text style={s.nutVal}><Text style={s.nutWord}>{t(nutWord(n, v))}</Text>  {nutText(n, v)}</Text>
                  )}
                  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: any }} hitSlop={8} style={s.anyBox}
                    onPress={() => { tap(); set({ [n.k]: any ? nutSet(n, n.start) : 0 }); }}>
                    <Ionicons name={any ? 'checkbox' : 'square-outline'} size={20} color={any ? C.leaf : C.muted} />
                    <Text style={s.anyText}>{t('Any')}</Text>
                  </Pressable>
                </View>
                <Slider label={t(n.name)} value={v} min={n.min} max={n.max} step={n.step} disabled={any}
                  onChange={(x) => set({ [n.k]: nutSet(n, x) })} />
              </View>
            );
          })}
        </Card>

        <Card icon="earth" title={t('Favourite cuisines')} hint={t('Shown first. You still see the rest.')}>
          <Chips>{CUISINES.map((c) => <Chip key={c} label={t(c)} on={P.cui.includes(c)} onPress={() => set({ cui: toggle(P.cui, c) })} />)}</Chips>
        </Card>

        <Card icon="calendar" title={t('Plan my week')} hint={t(week.on ? 'Meals you haven’t cooked stay. We add new ones up to this number and remind you to shop.' : 'We pick new meals for you every Sunday and remind you to shop.')}>
          <View style={s.row}>
            <Switch value={week.on} onValueChange={(on) => setWeek(on)} trackColor={{ true: C.leaf, false: C.line }} />
            <T style={{ flex: 1, fontSize: 14 }}>{t('New meals every Sunday')}</T>
          </View>
          {week.on && (
            <View style={s.row}>
              <Stepper value={week.n} min={1} max={10} label={tn(week.n, '{n} meal a week', '{n} meals a week')} onChange={(n) => setWeek(true, n)} />
            </View>
          )}
          {week.on && !pro && <Text style={s.note}>{t('Plan my week is part of Mealset Pro, so it’s paused for now.')}</Text>}
          {week.on && noReminder && <Text style={s.note}>{t('Reminders are off for Mealset in your iPhone Settings, so we’ll just plan your meals.')}</Text>}
        </Card>

        <Card icon="scale" title={t('Units')} hint={t('For meat, fish and produce weights.')}>
          <Segments value={P.units} onChange={(v) => set({ units: v })} options={[['metric', t('Metric (kg, g)')], ['imperial', t('Imperial (lb, oz)')]]} />
        </Card>

        {!welcome && <LanguageCard />}

        {/* Shown only once usage stats are set up, so the app never offers a switch for something it does not do. */}
        {analyticsConfigured && (
          <Card icon="lock-closed" title={t('Privacy')} hint={t('Things like “cooked Chicken curry” or “opened the grocery list”, so we know what to improve. Never your name, email, notes or location.')}>
            <View style={s.row}>
              <Switch
                value={stats}
                onValueChange={(on) => {
                  // Record the switch-off itself, then stop. Saved right away (no need to press Save).
                  if (!on) track('analytics_turned_off');
                  update((st) => ({ ...st, analytics: on }));
                }}
                trackColor={{ true: C.leaf, false: C.line }}
              />
              <T style={{ flex: 1, fontSize: 14 }}>{t('Share anonymous usage stats')}</T>
            </View>
          </Card>
        )}
        <Text style={s.revision}>{t('Version {n}', { n: REVISION })}</Text>
      </ScrollView>

      <View style={[s.bar, { paddingBottom: 12 + insets.bottom }]}>
        <Text style={[s.count, fitCount === 0 && { color: C.warn }]}>
          {fitCount === 0 ? t('No recipes fit. Try removing something.') : t('{n} of {total} recipes fit you', { n: fitCount, total: meals.length })}
        </Text>
        <Button title={t(welcome ? 'Start' : 'Done')} big onPress={() => { tap(); if (welcome) { commit(); welcome.onDone(); } else router.back(); }} />
        <Text style={s.saved}>{t('Changes are saved as you go.')}</Text>
      </View>
    </View>
  );
}

/** Language: the phone's own by default, or any one picked here. Saved right away. */
function LanguageCard() {
  const { state, update } = useStore();
  const pick = (l: Lang | undefined) => { track('language_set', { lang: l || 'phone' }); update((st) => ({ ...st, lang: l })); };
  return (
    <Card icon="language" title={t('Language')} hint={t('Recipes, steps and the grocery list follow it too.')}>
      <Chips>
        <Chip label={t('Same as my phone')} on={!state.lang} onPress={() => pick(undefined)} />
        {LANGS.map(([k, name]) => <Chip key={k} label={name} on={state.lang === k} onPress={() => pick(k)} />)}
      </Chips>
      <Text style={s.hint}>{t('Farsi and Arabic read right to left, so Mealset restarts once to switch.')}</Text>
    </Card>
  );
}

/** Top of Settings once Pro is for sale: get Pro, or see your plan, manage it and restore. */
function ProCard() {
  const { subscribed, until, willRenew, need, restore } = usePro();
  const date = until ? new Date(until).toLocaleDateString(locale(), { month: 'long', day: 'numeric', year: 'numeric' }) : '';
  const doRestore = () => {
    tap();
    restore()
      .then((found) => Alert.alert(t(found ? 'Pro restored' : 'No Pro plan found'), t(found ? 'Welcome back!' : 'We couldn’t find Mealset Pro on this Apple ID.')))
      .catch(() => Alert.alert(t('Couldn’t restore'), t('Please check your connection and try again.')));
  };
  return (
    <Card icon="sparkles" title="Mealset Pro" hint={subscribed ? (date ? t(willRenew ? 'You have Pro. Renews {date}.' : 'You have Pro. Ends {date}.', { date }) : t('You have Pro. Thank you!')) : t('More meals at a time, Plan my week, nutrition targets and more.')}>
      {subscribed ? (
        <Button title={t('Manage subscription')} kind="ghost" onPress={() => Linking.openURL('https://apps.apple.com/account/subscriptions')} />
      ) : (
        <Button title={t('See Pro')} onPress={() => need('settings')} />
      )}
      {!subscribed && <Button title={t('Restore purchases')} kind="link" onPress={doRestore} />}
    </Card>
  );
}

const s = StyleSheet.create({
  intro: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 4 },
  welcomeTitle: { fontFamily: F.displayBold, fontSize: 26, color: C.ink },
  introText: { flex: 1, fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.muted },
  reset: { fontFamily: F.semibold, fontSize: 14, color: C.leaf, paddingTop: 1 },
  card: { backgroundColor: C.bg, borderRadius: 18, padding: 16, gap: 12, ...shadow },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.leafSoft, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontFamily: F.display, fontSize: 18, lineHeight: 22, color: C.ink },
  hint: { fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.muted, marginTop: 1 },
  sub: { fontFamily: F.semibold, fontSize: 12, letterSpacing: ls(0.6), textTransform: 'uppercase', color: C.muted, marginBottom: -4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  seg: { flexDirection: 'row', backgroundColor: C.surface, borderRadius: 10, padding: 2, borderWidth: 1, borderColor: C.line },
  segItem: { flex: 1, paddingVertical: 6, paddingHorizontal: 4, borderRadius: 8, alignItems: 'center' },
  segOn: { backgroundColor: C.leaf },
  segText: { fontFamily: F.medium, fontSize: 13, color: C.ink },
  segTextOn: { color: C.leafInk, fontFamily: F.semibold },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: 8, paddingHorizontal: 16, paddingTop: 10, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line },
  nutRow: { gap: 2 },
  nutName: { flex: 1, fontFamily: F.semibold, fontSize: 15, color: C.ink },
  nutOff: { fontFamily: F.body, fontSize: 13, color: C.muted },
  nutVal: { fontFamily: F.body, fontSize: 13, color: C.ink },
  nutWord: { fontFamily: F.semibold, color: C.leaf },
  anyBox: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 12 },
  anyText: { fontFamily: F.medium, fontSize: 13, color: C.ink },
  note: { fontFamily: F.body, fontSize: 12, color: C.leaf },
  revision: { fontFamily: F.body, fontSize: 12, color: C.muted, textAlign: 'center', marginTop: 4 },
  levelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  saved: { fontFamily: F.body, fontSize: 12, color: C.muted, textAlign: 'center', marginTop: -2 },
  count: { fontFamily: F.medium, fontSize: 13, color: C.muted, textAlign: 'center' },
});
