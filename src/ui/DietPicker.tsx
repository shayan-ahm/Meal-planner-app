// The pick-one diet list, plus Keto, which combines with any of them. Shared by Preferences and the first-run setup.
import { StyleSheet, Text, View } from 'react-native';
import { DIET_CHOICES, dietOn, ketoOn, toggleDiet, toggleKeto } from '../lib/logic';
import type { Prefs } from '../lib/types';
import { Chip } from './kit';
import { C, F } from './theme';

export function DietPicker({ prefs, onChange, center }: { prefs: Prefs; onChange: (p: Prefs) => void; center?: boolean }) {
  return (
    <View style={{ gap: 10 }}>
      <View style={[s.chips, center && { justifyContent: 'center' }]}>
        {DIET_CHOICES.map(([k, l, e]) => <Chip key={k} label={`${e} ${l}`} on={dietOn(prefs, k)} onPress={() => onChange(toggleDiet(prefs, k))} />)}
      </View>
      <View style={[s.plus, center && { justifyContent: 'center' }]}>
        <Text style={s.plusText}>Plus</Text>
        <Chip label="🥩 Keto" on={ketoOn(prefs)} onPress={() => onChange(toggleKeto(prefs))} />
        {ketoOn(prefs) && !center && <Text style={s.plusText}>Carbs up to {prefs.maxCarb}g a serving</Text>}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  plus: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  plusText: { fontFamily: F.body, fontSize: 13, color: C.muted },
});
