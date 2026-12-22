// Meal prep pieces used on more than one screen. Only shown while the Meal prep switch is on.
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { prepFact } from '../data/prep';
import { router } from 'expo-router';
import { recipe, rName } from '../lib/logic';
import { PREP_DAYS, together } from '../lib/prepPlan';
import type { AppState } from '../lib/types';
import { actions, useStore } from '../lib/store';
import { track } from '../lib/analytics';
import { lang, locale, t, tn } from '../i18n';
import { Button, Photo, tap } from './kit';
import { Segments } from './SettingsKit';
import { C, F, shadow } from './theme';

/** "Keeps 4 days · freezes well" */
export const keepsText = (id: string) => {
  const f = prepFact(id);
  if (!f) return '';
  return tn(f.days, 'Keeps {n} day', 'Keeps {n} days') + (f.freeze ? ' · ' + t('freezes well') : '');
};

/** On a recipe page: how well this meal keeps. */
export function PrepNote({ id }: { id: string }) {
  const f = prepFact(id);
  if (!f) return null;
  return (
    <View style={s.note}>
      <Ionicons name={f.level === 2 ? 'checkmark-circle' : 'snow-outline'} size={18} color={C.leaf} />
      <Text style={s.noteText}>
        <Text style={s.bold}>{t(f.level === 2 ? 'Great for meal prep' : f.level === 1 ? 'Fine for a few days' : 'Best eaten fresh')}</Text>
        {f.days ? ' · ' + keepsText(id) : ''}
      </Text>
    </View>
  );
}

/** Everything about Meal prep in one card on My meals. English only for now: the plan's texts aren't translated yet. */
export function PrepCard({ boxes }: { boxes: number }) {
  const { state, update } = useStore();
  if (lang() !== 'en') return null;
  const on = !!state.prep?.on, days = state.prep?.days || 4;
  return (
    <View style={s.prep}>
      <View style={s.switch}>
      <View style={{ flex: 1 }}>
        <Text style={s.switchText}>{t('Meal prep')}</Text>
        <Text style={s.sub}>{t('Cook it all together, store it for later')}</Text>
      </View>
      <Switch
        value={on}
        onValueChange={(v) => { tap(); track('prep_switched', { on: v }); update(actions.setPrep(v)); }}
        trackColor={{ true: C.leaf, false: C.line }}
        thumbColor="#fff"
        ios_backgroundColor={C.line}
        accessibilityLabel={t('Meal prep')}
        accessibilityHint={t('Cook it all together, store it for later')}
      />
      </View>
      {on && (
        <>
          <Segments<number> value={days} options={PREP_DAYS.map((d): [number, string] => [d, tn(d, '{n} day', '{n} days')])} onChange={(d) => { track('prep_days_set', { days: d }); update(actions.setPrepDays(d)); }} />
          <Text style={s.sub}>{tn(state.hh, 'Dinner for {n} person, {days} days = {boxes} boxes', 'Dinner for {n} people, {days} days = {boxes} boxes', { days, boxes })}</Text>
        </>
      )}
    </View>
  );
}

/** A session was started with the meals that are on My meals now. */
export const resumes = (S: AppState) => {
  const now = together(S.plan).map((e) => e.r);
  return !!S.prepRun && S.prepRun.meals.length === now.length && S.prepRun.meals.every((m) => now.includes(m.r));
};
/** Opens the cooking plan: carries on where they were, or starts fresh if the meals have changed since. */
export const openPrep = (S: AppState, update: (f: (s: AppState) => AppState) => void) => {
  if (S.prepRun && !resumes(S)) update(actions.setRun(undefined));
  router.push('/prep');
};

const DAY = 864e5;
/** "Thursday": the last day to eat something cooked `at`, after `days` in the fridge. */
export const eatBy = (at: number, days: number) => new Date(at + days * DAY).toLocaleDateString(locale(), { weekday: 'long' });

/** On My meals after a session: what's in the fridge and until when. */
export function BoxesCard() {
  const { state, update } = useStore();
  const b = state.boxes;
  if (!b) return null;
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const rows = b.meals.map((m) => ({ ...m, f: prepFact(m.r), rec: recipe(m.r) })).filter((m) => m.rec && m.f);
  if (!rows.length) return null;
  return (
    <View style={s.card}>
      <Text style={s.title}>{t('Your boxes')}</Text>
      {rows.map((m) => {
        const over = now > new Date(b.at + m.f!.days * DAY).setHours(23, 59, 59);
        return (
          <View key={m.r} style={s.row}>
            <Photo r={m.rec!} style={s.th} />
            <View style={{ flex: 1 }}>
              <Text style={s.name} numberOfLines={1}>{rName(m.rec!)}</Text>
              {m.fridge > 0 && <Text style={[s.sub, over && { color: C.warn }]}>{over ? t('Past its fridge days. Throw away what’s left.') : tn(m.fridge, '{n} box in the fridge · eat by {day}', '{n} boxes in the fridge · eat by {day}', { day: eatBy(b.at, m.f!.days) })}</Text>}
              {m.freezer > 0 && <Text style={s.sub}>{tn(m.freezer, '{n} box in the freezer', '{n} boxes in the freezer')}</Text>}
            </View>
          </View>
        );
      })}
      <Button title={t('All eaten')} kind="link" onPress={() => update(actions.clearBoxes())} />
    </View>
  );
}

const s = StyleSheet.create({
  prep: { backgroundColor: C.surface, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14, gap: 10, ...shadow },
  switch: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  switchText: { fontFamily: F.semibold, fontSize: 15, color: C.ink },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.leafSoft, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12 },
  noteText: { flex: 1, fontFamily: F.body, fontSize: 14, color: C.ink },
  bold: { fontFamily: F.semibold },
  card: { backgroundColor: C.surface, borderRadius: 14, padding: 14, paddingBottom: 4, gap: 10, ...shadow },
  title: { fontFamily: F.display, fontSize: 17, color: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  th: { width: 48, height: 48, borderRadius: 10 },
  name: { fontFamily: F.display, fontSize: 15, color: C.ink },
  sub: { fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.muted },
});
