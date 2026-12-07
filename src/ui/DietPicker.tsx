// Diet choices in small groups, shared by Preferences and the first-run setup.
import { StyleSheet, Text, View } from 'react-native';
import { DIET_GROUPS, dietChoice, dietOn, toggleDiet } from '../lib/logic';
import type { Prefs } from '../lib/types';
import { Chip } from './kit';
import { C, F } from './theme';

export function DietPicker({ prefs, onChange, center, groups = DIET_GROUPS.length }: { prefs: Prefs; onChange: (p: Prefs) => void; center?: boolean; groups?: number }) {
  return (
    <View style={{ gap: 14 }}>
      {DIET_GROUPS.slice(0, groups).map((g) => (
        <View key={g.title} style={{ gap: 8 }}>
          {groups > 1 && <Text style={[s.sub, center && { textAlign: 'center' }]}>{g.title} <Text style={s.hint}>· {g.hint}</Text></Text>}
          <View style={[s.chips, center && { justifyContent: 'center' }]}>
            {g.keys.map((k) => {
              const [, l, e] = dietChoice(k);
              return <Chip key={k} label={`${e} ${l}`} on={dietOn(prefs, k)} onPress={() => onChange(toggleDiet(prefs, k))} />;
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  sub: { fontFamily: F.semibold, fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', color: C.muted },
  hint: { fontFamily: F.body, letterSpacing: 0, textTransform: 'none', color: C.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
