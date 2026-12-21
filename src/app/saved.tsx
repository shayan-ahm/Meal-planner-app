import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { track } from '../lib/analytics';
import { recipe, rName } from '../lib/logic';
import { FREE_MEALS, usePro } from '../lib/premium';
import { actions, useStore } from '../lib/store';
import { Button, H3, Muted, Photo } from '../ui/kit';
import { C, shadow } from '../ui/theme';
import { locale, t, tn } from '../i18n';

export default function SavedPlans() {
  const { state, update } = useStore();
  const { pro, need } = usePro();

  const use = (id: string, name: string) => {
    // A saved plan bigger than the free plan allows needs Pro.
    if (!pro && (state.saved.find((x) => x.id === id)?.plan.length || 0) > FREE_MEALS && !need('meals')) return;
    const go = () => { track('saved_plan_used', { meals: state.saved.find((x) => x.id === id)?.plan.length || 0 }); update(actions.loadSaved(id)); router.back(); };
    if (!state.plan.length) return go();
    Alert.alert(t('Use “{name}”?', { name }), t('This replaces the meals in your current plan.'), [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('Use this plan'), onPress: go },
    ]);
  };

  const remove = (id: string, name: string) =>
    Alert.alert(t('Delete “{name}”?', { name }), undefined, [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('Delete'), style: 'destructive', onPress: () => update(actions.deleteSaved(id)) },
    ]);

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      {!state.saved.length && <Muted>{t('No saved plans yet. On My meals, tap “Save this plan” to keep a set of meals you like.')}</Muted>}
      {state.saved.map((sp) => {
        const rs = sp.plan.map((p) => recipe(p.r)).filter(Boolean);
        return (
          <View key={sp.id} style={s.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <H3>{sp.name}</H3>
                <Muted>{tn(rs.length, '{n} meal', '{n} meals')} · {t('saved {date}', { date: new Date(sp.at).toLocaleDateString(locale()) })}</Muted>
              </View>
              <Pressable hitSlop={10} accessibilityLabel={t('Delete {name}', { name: sp.name })} onPress={() => remove(sp.id, sp.name)}>
                <Text style={{ fontSize: 24, color: C.muted }}>×</Text>
              </Pressable>
            </View>
            <View style={s.thumbs}>{rs.slice(0, 6).map((r) => <Photo key={r!.id} r={r!} style={s.thumb} />)}</View>
            <Muted numberOfLines={2}>{rs.map((r) => rName(r!)).join(' · ')}</Muted>
            <Button title={t('Use this plan')} onPress={() => use(sp.id, sp.name)} />
          </View>
        );
      })}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: 14, padding: 12, gap: 8, ...shadow },
  thumbs: { flexDirection: 'row', gap: 6 },
  thumb: { width: 44, height: 44, borderRadius: 10 },
});
