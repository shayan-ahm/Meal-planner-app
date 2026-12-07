// The pick-one diet list, shared by Preferences and the first-run setup.
import { StyleSheet, View } from 'react-native';
import { DIET_CHOICES, dietOn, toggleDiet } from '../lib/logic';
import type { Prefs } from '../lib/types';
import { Chip } from './kit';

export function DietPicker({ prefs, onChange, center }: { prefs: Prefs; onChange: (p: Prefs) => void; center?: boolean }) {
  return (
    <View style={[s.chips, center && { justifyContent: 'center' }]}>
      {DIET_CHOICES.map(([k, l, e]) => <Chip key={k} label={`${e} ${l}`} on={dietOn(prefs, k)} onPress={() => onChange(toggleDiet(prefs, k))} />)}
    </View>
  );
}

const s = StyleSheet.create({ chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } });
