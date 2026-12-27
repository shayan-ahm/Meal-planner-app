import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { track } from '../../lib/analytics';
import { buyText, listAsText, listModel, qtyText, subsFor, type ListRow } from '../../lib/logic';
import { mealRoom, usePro } from '../../lib/premium';
import { actions, useStore } from '../../lib/store';
import { reshuffleRecipes } from '../../lib/shuffle';
import { Button, Chip, H2, Label, Muted, tap } from '../../ui/kit';
import { TopBar } from '../../ui/Screen';
import { C, F } from '../../ui/theme';
import { ingName } from '../../i18n/content';
import { t, tn } from '../../i18n';

function Check({ on }: { on: boolean }) {
  return <View style={[s.box, on && s.boxOn]}>{on && <Text style={s.tick}>✓</Text>}</View>;
}

// The "you'll have X left over" tip is off for now (person asked, 2026-11-25).
const SHOW_LEFTOVER_TIP = false;

export default function GroceryList() {
  useFocusEffect(reshuffleRecipes);
  const { state, update } = useStore();
  const { pro, need } = usePro();
  const [extra, setExtra] = useState('');
  const m = listModel(state);
  const units = state.prefs.units;
  const empty = !m.aisles.length && !m.staples.length && !state.extras.length;
  const anyChecked = Object.values(state.checks).some(Boolean) || state.extras.some((x) => x.done);
  const itemCount = m.aisles.reduce((a, x) => a + x.rows.length, 0);
  useFocusEffect(useCallback(() => {
    track('grocery_list_viewed', { items: itemCount, meals: state.plan.length, extras: state.extras.length });
  }, [])); // eslint-disable-line react-hooks/exhaustive-deps

  const addExtra = () => {
    const t = extra.trim();
    if (!t) return;
    update(actions.addExtra(t));
    track('grocery_item_added');
    setExtra('');
  };

  const share = async () => {
    const text = listAsText(state);
    try {
      const res = await Share.share({ message: text });
      track('grocery_list_shared', { done: res.action === Share.sharedAction, meals: state.plan.length });
    } catch {
      await Clipboard.setStringAsync(text);
      Alert.alert(t('Copied'), t('Your list is copied. Paste it anywhere.'));
    }
  };

  const item = (r: ListRow) => {
    const done = !!state.checks[r.id] || state.have[r.id] === true;
    const sub = !done ? subsFor(r.id, state.prefs.avoid) : '';
    return (
      <Pressable
        key={r.id}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        onPress={() => { tap(); update(actions.toggleCheck(r.id)); }}
        style={[s.item, done && { opacity: 0.6 }]}
      >
        <Check on={done} />
        <View style={{ flex: 1 }}>
          <View style={s.nm}>
            <Text style={[s.name, done && s.struck]}>{ingName(r.id)}</Text>
            <Text style={s.q}>{buyText(r.g, r.q, units)}</Text>
          </View>
          {!!sub && <Text style={s.sub}>{t('Or: {things}', { things: sub })}</Text>}
        </View>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <TopBar />
      <ScrollView contentContainerStyle={s.main} keyboardShouldPersistTaps="handled">
        {empty ? (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>{t('Your list is empty')}</Text>
            <Muted style={{ textAlign: 'center' }}>{t('It builds itself from your meals. Add a few meals first.')}</Muted>
            <Button title={t('Choose meals')} onPress={() => router.navigate('/recipes?cat=all')} style={{ marginTop: 10, alignSelf: 'stretch' }} />
          </View>
        ) : (
          <View style={s.head}>
            <View style={{ flex: 1, gap: 2 }}>
              <H2>{m.toGet ? t('{n} to get', { n: m.toGet }) : t('All done') + ' 🎉'}</H2>
              <Muted>{tn(state.plan.filter((p) => !p.cooked).length, 'For {n} meal. Tick items as you shop.', 'For {n} meals. Tick items as you shop.')}</Muted>
            </View>
            {anyChecked && (
              <Pressable hitSlop={8} accessibilityRole="button" accessibilityLabel={t('Uncheck all')} onPress={() => { tap(); update(actions.uncheckAll()); }} style={s.round}>
                <Ionicons name="refresh" size={19} color={C.leaf} />
              </Pressable>
            )}
            <Pressable hitSlop={8} accessibilityRole="button" accessibilityLabel={t('Share list')} onPress={share} style={s.round}>
              <Ionicons name="share-outline" size={19} color={C.leaf} />
            </Pressable>
          </View>
        )}

        {SHOW_LEFTOVER_TIP && m.leftoverTip && (
          <View style={s.tip}>
            <Text style={s.tipText}>
              You’ll have <Text style={s.b}>{qtyText(m.leftoverTip.row.g, m.leftoverTip.row.left, units)} {m.leftoverTip.row.g.name.split(',')[0].toLowerCase()}</Text> left over.{' '}
              <Text style={s.b}>{m.leftoverTip.recipe.n}</Text> uses it up.
            </Text>
            <Button title="Add it" kind="link" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} onPress={() => { if (!mealRoom(state, pro) && !need('meals')) return; track('meal_added', { recipe: m.leftoverTip!.recipe.id, from: 'leftover_tip' }); update(actions.addMeal(m.leftoverTip!.recipe.id, state.hh)); }} />
          </View>
        )}

        {m.aisles.map((a) => (
          <View key={a.aisle} style={s.aisle}>
            <Label style={s.aisleTitle}>{t(a.aisle)}</Label>
            <View style={s.group}>{a.rows.map(item)}</View>
          </View>
        ))}

        {state.extras.length > 0 && (
          <View style={s.aisle}>
            <Label style={s.aisleTitle}>{t('Other')}</Label>
            <View style={s.group}>
            {state.extras.map((x, i) => (
              <Pressable key={i} accessibilityRole="checkbox" accessibilityState={{ checked: !!x.done }} onPress={() => { tap(); update(actions.toggleExtra(i)); }} style={[s.item, x.done && { opacity: 0.6 }]}>
                <Check on={!!x.done} />
                <Text style={[s.name, { flex: 1 }, x.done && s.struck]}>{x.name}</Text>
                <Pressable hitSlop={10} accessibilityLabel={t('Remove {name}', { name: x.name })} onPress={() => update(actions.removeExtra(i))}>
                  <Ionicons name="close" size={18} color={C.muted} />
                </Pressable>
              </Pressable>
            ))}
            </View>
          </View>
        )}

        {m.staples.length > 0 && (
          <View style={s.aisle}>
            <Label style={s.aisleTitle}>{t('Probably in your pantry')}</Label>
            <View style={s.group}>
            {m.staples.map((r) => {
              const out = state.have[r.id] === false;
              const got = out && !!state.checks[r.id];
              return (
                <Pressable key={r.id} disabled={!out} onPress={() => { tap(); update(actions.toggleCheck(r.id)); }} style={[s.item, got && { opacity: 0.6 }]}>
                  {out && <Check on={got} />}
                  <View style={[s.nm, { flex: 1 }]}>
                    <Text style={[s.name, got && s.struck]}>{ingName(r.id)}</Text>
                    <Text style={s.q}>{buyText(r.g, r.q, units)}</Text>
                  </View>
                  <Chip label={t(out ? 'On list' : 'I’m out')} on={out} onPress={() => update(actions.toggleOut(r.id))} />
                </Pressable>
              );
            })}
            </View>
          </View>
        )}

        <View style={s.addRow}>
          <TextInput
            value={extra}
            onChangeText={setExtra}
            onSubmitEditing={addExtra}
            placeholder={t('Add something else…')}
            placeholderTextColor={C.muted}
            returnKeyType="done"
            style={s.input}
            accessibilityLabel={t('Add item')}
          />
          <Pressable accessibilityRole="button" accessibilityLabel={t('Add item')} onPress={addExtra} style={s.addBtn}>
            <Ionicons name="add" size={22} color={C.leafInk} />
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  main: { padding: 16, gap: 12, paddingBottom: 40 },
  empty: { alignItems: 'center', gap: 4, paddingVertical: 28, paddingHorizontal: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.line, borderRadius: 14 },
  emptyTitle: { fontFamily: F.semibold, fontSize: 15, color: C.ink },
  tip: { backgroundColor: C.leafSoft, borderRadius: 12, paddingTop: 10, paddingHorizontal: 12, paddingBottom: 2 },
  tipText: { fontFamily: F.body, fontSize: 13, lineHeight: 19, color: C.ink },
  b: { fontFamily: F.semibold },
  aisle: { gap: 4 },
  aisleTitle: { fontSize: 12, paddingTop: 8, paddingBottom: 4, paddingHorizontal: 2 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  round: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.leafSoft, alignItems: 'center', justifyContent: 'center' },
  group: { backgroundColor: C.surface, borderRadius: 14, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: '#B7C4BC', alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg },
  boxOn: { backgroundColor: C.leaf, borderColor: C.leaf },
  tick: { color: '#fff', fontSize: 14, fontFamily: F.semibold, lineHeight: 16 },
  nm: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  name: { fontFamily: F.medium, fontSize: 15, color: C.ink, flexShrink: 1 },
  struck: { textDecorationLine: 'line-through', color: C.muted },
  q: { fontFamily: F.body, fontSize: 13, color: C.muted, marginLeft: 'auto' },
  sub: { fontFamily: F.body, fontSize: 12.5, lineHeight: 17, color: C.muted, marginTop: 2 },
  addRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  input: { flex: 1, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, fontFamily: F.body, fontSize: 15, color: C.ink },
  addBtn: { width: 46, borderRadius: 12, backgroundColor: C.leaf, alignItems: 'center', justifyContent: 'center' },
});
