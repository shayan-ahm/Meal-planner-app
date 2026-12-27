import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, ls } from './theme';
import { t } from '../i18n';

/** Top bar used on every tab: the app name and a shortcut to Preferences. */
export function TopBar({ children }: { children?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.top, { paddingTop: insets.top + 10 }]}>
      <View style={s.row}>
        <Text style={s.brand} accessibilityRole="header">Meal<Text style={{ color: C.leaf }}>set</Text></Text>
        <View style={{ flex: 1 }} />
        <Pressable accessibilityRole="button" accessibilityLabel={t('How it works')} hitSlop={6} onPress={() => router.push('/welcome')} style={({ pressed }) => [s.icon, pressed && { opacity: 0.6 }]}>
          <Ionicons name="help" size={20} color={C.leaf} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Settings')} hitSlop={6} onPress={() => router.push('/preferences')} style={({ pressed }) => [s.settings, pressed && { opacity: 0.6 }]}>
          <Ionicons name="options-outline" size={18} color={C.leaf} />
          <Text style={s.settingsText}>{t('Settings')}</Text>
        </Pressable>
      </View>
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  top: { backgroundColor: C.bg, paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { fontFamily: F.displayBold, fontSize: 27, color: C.ink, letterSpacing: ls(-0.4) },
  icon: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.leafSoft, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  // Settings is a labelled pill so people notice it and set their diet and dislikes.
  settings: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 14, borderRadius: 19, backgroundColor: C.leafSoft, borderWidth: 1.5, borderColor: C.leaf, marginLeft: 8 },
  settingsText: { fontFamily: F.semibold, fontSize: 15, color: C.leaf },
});
