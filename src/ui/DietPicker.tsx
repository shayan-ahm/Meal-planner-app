// The pick-one diet list, plus Keto or Low carb, which combine with any of them. Shared by Preferences and the first-run setup.
import { StyleSheet, Text, View } from 'react-native';
import { DIET_CHOICES, dietOn, ketoOn, lowCarbOn, toggleDiet, toggleKeto, toggleLowCarb } from '../lib/logic';
import type { Prefs } from '../lib/types';
import { Chip } from './kit';
import { C, F } from './theme';
import { t } from '../i18n';

export function DietPicker({ prefs, onChange, center }: { prefs: Prefs; onChange: (p: Prefs) => void; center?: boolean }) {
  return (
    <View style={{ gap: 10 }}>
      <View style={[s.chips, center && { justifyContent: 'center' }]}>
        {DIET_CHOICES.map(([k, l, e]) => <Chip key={k} label={`${e} ${t(l)}`} on={dietOn(prefs, k)} onPress={() => onChange(toggleDiet(prefs, k))} />)}
      </View>
      <View style={[s.plus, center && { justifyContent: 'center' }]}>
        <Text style={s.plusText}>{t('Plus')}</Text>
        <Chip label={'🥩 ' + t('Keto')} on={ketoOn(prefs)} onPress={() => onChange(toggleKeto(prefs))} />
        <Chip label={'🥑 ' + t('Low carb')} on={lowCarbOn(prefs)} onPress={() => onChange(toggleLowCarb(prefs))} />
      </View>
      {!center && (prefs.diet === 'flexitarian' || prefs.diet === 'paleo' || ketoOn(prefs) || lowCarbOn(prefs)) && (
        <Text style={s.plusText}>
          {[prefs.diet === 'flexitarian' && t('Mostly veggie and fish meals, meat now and then.'), prefs.diet === 'paleo' && t('No grains, beans, dairy or added sugar.'), (ketoOn(prefs) || lowCarbOn(prefs)) && t('Carbs up to {n}g a serving.', { n: prefs.maxCarb })].filter(Boolean).join(' ')}
        </Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  plus: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  plusText: { fontFamily: F.body, fontSize: 13, color: C.muted },
});
