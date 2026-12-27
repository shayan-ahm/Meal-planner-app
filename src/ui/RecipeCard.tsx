import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { track } from '../lib/analytics';
import { info, rName, timeText } from '../lib/logic';
import { mealRoom, usePro } from '../lib/premium';
import { actions, inPlan, useStore } from '../lib/store';
import type { Recipe } from '../lib/types';
import { Heart, Photo, Tag, tap } from './kit';
import { C, F, shadow, ls } from './theme';
import { t } from '../i18n';

/** Grid card with a one-tap "+" to add the meal to the plan. */
export function RecipeCard({ r, note }: { r: Recipe; note?: ReactNode }) {
  const { state, update } = useStore();
  const { pro, need } = usePro();
  const f = info(r);
  const added = inPlan(state, r);
  const stars = state.reviews[r.id]?.stars || 0;
  const tags = [f.type !== 'Meal' ? f.type : '', f.labels.find((l) => l === 'Vegan' || l === 'Vegetarian') || '', f.keto ? 'Keto' : '', f.hp ? 'High protein' : '']
    .filter(Boolean).slice(0, 2);
  return (
    <View style={s.wrap}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('Open {name}', { name: rName(r) })} onPress={() => router.push(`/recipe/${r.id}`)} style={s.card}>
        <Photo r={r} style={s.photo} />
        <View style={s.body}>
          <Text style={s.title} numberOfLines={2}>{rName(r)}</Text>
          <Text style={s.facts}>{timeText(r.t)}{f.macro ? ` · ${f.macro.kcal} ${t('kcal')}` : ''}</Text>
          {stars > 0 && <Text style={s.stars}>{'★'.repeat(stars)}<Text style={{ color: C.line }}>{'★'.repeat(5 - stars)}</Text></Text>}
          {note}
          {!note && tags.length > 0 && <View style={s.tags}>{tags.map((t) => <Tag key={t} label={t} alt={t === 'High protein'} />)}</View>}
        </View>
      </Pressable>
      <Heart id={r.id} from="card" size={24} onPhoto style={s.heart} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(added ? 'Remove {name} from my meals' : 'Add {name} to my meals', { name: rName(r) })}
        accessibilityState={{ selected: added }}
        hitSlop={6}
        onPress={() => {
          tap();
          if (!added && !mealRoom(state, pro) && !need('meals')) return;
          track(added ? 'meal_removed' : 'meal_added', { recipe: r.id, from: 'card' });
          update(added ? actions.removeMeal(r.id) : actions.addMeal(r.id, state.hh));
        }}
        style={[s.add, added && s.addOn]}
      >
        <Text style={[s.addText, added && { color: '#fff', fontSize: 18 }]}>{added ? '✓' : '+'}</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, position: 'relative' },
  card: { backgroundColor: C.surface, borderRadius: 14, overflow: 'hidden', ...shadow },
  photo: { width: '100%', aspectRatio: 4 / 3, backgroundColor: C.leafSoft },
  body: { padding: 10, gap: 3 },
  title: { fontFamily: F.display, fontSize: 15, lineHeight: 19, color: C.ink },
  facts: { fontFamily: F.body, fontSize: 12, color: C.muted },
  stars: { color: C.star, fontSize: 12, letterSpacing: ls(1) },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 2 },
  add: {
    position: 'absolute', top: 8, right: 8, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.96)',
    alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 3,
  },
  addOn: { backgroundColor: C.leaf },
  heart: { position: 'absolute', top: 12, left: 12 },
  addText: { color: C.leaf, fontSize: 24, lineHeight: 26, fontFamily: F.semibold },
});
