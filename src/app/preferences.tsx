// Preferences: a few friendly cards. Everything is optional; recipes and "Pick for me" follow it.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AVOID, CUISINES, EQUIPMENT, RECIPES } from '../data/recipes';
import { track } from '../lib/analytics';
import { COVERED_BY_DIET, defaultPrefs, DAILY_CAL, fits, mealCal, NUTRITION_LEVELS } from '../lib/logic';
import { useStore } from '../lib/store';
import type { Prefs } from '../lib/types';
import { Button, Chip, Stepper, T, tap } from '../ui/kit';
import { DietPicker } from '../ui/DietPicker';
import { C, F, shadow } from '../ui/theme';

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

export default function Preferences() {
  const { state, update } = useStore();
  const [P, setP] = useState<Prefs>(state.prefs);
  const [hh, setHh] = useState(state.hh);
  const [applyAll, setApplyAll] = useState(false);
  const insets = useSafeAreaInsets();
  const stats = state.analytics !== false;
  const set = (patch: Partial<Prefs>) => setP({ ...P, ...patch });
  const meals = RECIPES;
  const fitCount = useMemo(() => meals.filter((r) => fits(r, P)).length, [meals, P]);

  const save = () => {
    // Only the kind of choices, never the allergy list itself.
    track('preferences_saved', {
      diet: P.diet, units: P.units, people: hh, avoid_count: P.avoid.length, goals_count: P.goals.length,
      max_time: P.maxT, max_calories: P.maxCal, cuisines_count: P.cui.length,
    });
    update((st) => ({ ...st, prefs: P, hh, plan: applyAll ? st.plan.map((p) => ({ ...p, s: hh })) : st.plan }));
    router.back();
  };
  const covered = COVERED_BY_DIET[P.diet] || [];
  // Nutrition stays one tidy line for people who don't care; it opens for those who do.
  const nutSummary = [
    ...(P.dailyCal ? [`${P.dailyCal.toLocaleString('en-US')} kcal a day`] : []),
    ...NUTRITION_LEVELS.flatMap(([k, name, , , steps]) => {
      const st = steps.find((x) => x[1] === P[k]);
      return st ? [st[0] === 'Keto' ? 'Keto' : st[0] === 'None' ? `No ${name.toLowerCase()}` : `${st[0]} ${name.toLowerCase()}`] : [];
    }),
  ];
  const [nutOpen, setNutOpen] = useState(nutSummary.length > 0);
  const avoidChip = ([k, l]: [string, string, string]) => (
    <Chip key={k} label={`${AVOID_ICON[k] || ''} ${l}`.trim()} on={P.avoid.includes(k)} onPress={() => set({ avoid: toggle(P.avoid, k) })} />
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.surface }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 110 + insets.bottom }}>
        <View style={s.intro}>
          <Text style={s.introText}>Tell us a little about you. We’ll only show and pick meals that fit. Everything is optional.</Text>
          <Pressable hitSlop={10} accessibilityRole="button" onPress={() => { tap(); setP(defaultPrefs()); setHh(2); }}>
            <Text style={s.reset}>Reset</Text>
          </Pressable>
        </View>

        <Card icon="people" title="Cooking for" hint="Recipes are scaled to this many servings.">
          <View style={s.row}>
            <Stepper value={hh} label={`${hh} ${hh === 1 ? 'person' : 'people'}`} onChange={setHh} />
          </View>
          {state.plan.length > 0 && hh !== state.hh && (
            <View style={s.row}>
              <Switch value={applyAll} onValueChange={setApplyAll} trackColor={{ true: C.leaf, false: C.line }} />
              <T style={{ flex: 1, fontSize: 14 }}>Also update the meals already in my list</T>
            </View>
          )}
        </Card>

        <Card icon="leaf" title="Diet" hint="Pick one.">
          <DietPicker prefs={P} onChange={setP} />
        </Card>

        <Card icon="nutrition" title="Nutrition" hint={nutOpen ? 'Normal means no limit. Change only what matters to you.' : undefined}>
          {!nutOpen ? (
            <Pressable accessibilityRole="button" onPress={() => { tap(); setNutOpen(true); }} style={s.nutClosed}>
              <Text style={s.nutClosedText} numberOfLines={2}>{nutSummary.length ? nutSummary.join(' · ') : 'Normal. Any meal is fine.'}</Text>
              <Text style={s.reset}>Adjust</Text>
            </Pressable>
          ) : (<>
          <View style={s.levelHead}>
            <Sub>Daily calories</Sub>
            {!P.dailyCal && <Text style={[s.note, { color: C.muted }]}>Not sure? Leave it on Any</Text>}
          </View>
          <Segments value={P.dailyCal} onChange={(v) => set({ dailyCal: v })} options={[[0, 'Any'], ...DAILY_CAL.map((n): [number, string] => [n, n.toLocaleString('en-US')])]} />
          {P.dailyCal > 0 && (
            <View style={{ gap: 6 }}>
              <View style={s.levelHead}>
                <Sub>Main meals a day</Sub>
                <Text style={s.note}>Up to {mealCal(P)} kcal a serving</Text>
              </View>
              <Segments value={P.mealsDay} onChange={(v) => set({ mealsDay: v })} options={[[2, '2'], [3, '3']]} />
            </View>
          )}
          {NUTRITION_LEVELS.map(([k, name, unit, least, steps]) => {
            const st = steps.find((x) => x[1] === P[k]);
            return (
              <View key={k} style={{ gap: 6 }}>
                <View style={s.levelHead}>
                  <Sub>{name}</Sub>
                  {!!st && <Text style={s.note}>{st[1] < 0 ? 'No sweeteners or sweet sauces' : least ? `${st[1]}${unit} or more a serving` : `${st[1]}${unit} or less a serving`}</Text>}
                </View>
                <Segments value={P[k]} onChange={(v) => set({ [k]: v })} options={[[0, 'Normal'], ...steps.map(([l, v]): [number, string] => [v, l])]} />
              </View>
            );
          })}
          </>)}
        </Card>

        <Card icon="close-circle" title="Leave out" hint="Allergies and foods you don’t eat. Meals with these are always hidden.">
          <Chips>{LEAVE_OUT.filter((k) => !covered.includes(k)).map((k) => avoidChip(AVOID.find((x) => x[0] === k)!))}</Chips>
        </Card>

        <Card icon="timer" title="Quick and easy">
          <Sub>Time to cook</Sub>
          <Segments value={P.maxT} onChange={(v) => set({ maxT: v })} options={[[0, 'Any'], [20, '20 min'], [30, '30 min'], [45, '45 min']]} />
          <Sub>Ingredients to buy</Sub>
          <Segments value={P.maxIng} onChange={(v) => set({ maxIng: v })} options={[[0, 'Any'], [5, '5 or fewer'], [7, '7 or fewer']]} />
          <Sub>My kitchen has</Sub>
          <Chips>{EQUIPMENT.map((e) => <Chip key={e} label={e} on={P.eq.includes(e)} onPress={() => set({ eq: toggle(P.eq, e) })} />)}</Chips>
        </Card>

        <Card icon="earth" title="Favourite cuisines" hint="Shown first. You still see the rest.">
          <Chips>{CUISINES.map((c) => <Chip key={c} label={c} on={P.cui.includes(c)} onPress={() => set({ cui: toggle(P.cui, c) })} />)}</Chips>
        </Card>

        <Card icon="scale" title="Units" hint="For meat, fish and produce weights.">
          <Segments value={P.units} onChange={(v) => set({ units: v })} options={[['metric', 'Metric (kg, g)'], ['imperial', 'Imperial (lb, oz)']]} />
        </Card>

        <Card icon="lock-closed" title="Privacy" hint="Things like “cooked Chicken curry” or “opened the grocery list”, so we know what to improve. Never your name, email, notes or location.">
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
            <T style={{ flex: 1, fontSize: 14 }}>Share anonymous usage stats</T>
          </View>
        </Card>
      </ScrollView>

      <View style={[s.bar, { paddingBottom: 12 + insets.bottom }]}>
        <Text style={[s.count, fitCount === 0 && { color: C.warn }]}>
          {fitCount === 0 ? 'No recipes fit. Try removing something.' : `${fitCount} of ${meals.length} recipes fit you`}
        </Text>
        <Button title="Save" big onPress={save} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  intro: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 4 },
  introText: { flex: 1, fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.muted },
  reset: { fontFamily: F.semibold, fontSize: 14, color: C.leaf, paddingTop: 1 },
  card: { backgroundColor: C.bg, borderRadius: 18, padding: 16, gap: 12, ...shadow },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.leafSoft, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontFamily: F.display, fontSize: 18, lineHeight: 22, color: C.ink },
  hint: { fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.muted, marginTop: 1 },
  sub: { fontFamily: F.semibold, fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', color: C.muted, marginBottom: -4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  seg: { flexDirection: 'row', backgroundColor: C.surface, borderRadius: 12, padding: 3, borderWidth: 1, borderColor: C.line },
  segItem: { flex: 1, paddingVertical: 9, paddingHorizontal: 4, borderRadius: 9, alignItems: 'center' },
  segOn: { backgroundColor: C.leaf },
  segText: { fontFamily: F.medium, fontSize: 13, color: C.ink },
  segTextOn: { color: C.leafInk, fontFamily: F.semibold },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: 8, paddingHorizontal: 16, paddingTop: 10, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line },
  nutClosed: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14 },
  nutClosedText: { flex: 1, fontFamily: F.medium, fontSize: 14, color: C.ink },
  note: { fontFamily: F.body, fontSize: 12, color: C.leaf },
  levelHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  count: { fontFamily: F.medium, fontSize: 13, color: C.muted, textAlign: 'center' },
});
