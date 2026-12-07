import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from './theme';

/** Top bar used on every tab: the app name and a shortcut to Preferences. */
export function TopBar({ children }: { children?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.top, { paddingTop: insets.top + 10 }]}>
      <View style={s.row}>
        <Text style={s.brand} accessibilityRole="header">Meal<Text style={{ color: C.leaf }}>set</Text></Text>
        <View style={{ flex: 1 }} />
        <Pressable accessibilityRole="button" accessibilityLabel="How it works" hitSlop={6} onPress={() => router.push('/welcome')} style={({ pressed }) => [s.icon, pressed && { opacity: 0.6 }]}>
          <Ionicons name="help" size={20} color={C.leaf} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Preferences" hitSlop={6} onPress={() => router.push('/preferences')} style={({ pressed }) => [s.icon, pressed && { opacity: 0.6 }]}>
          <Ionicons name="options-outline" size={20} color={C.leaf} />
        </Pressable>
      </View>
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  top: { backgroundColor: C.bg, paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { fontFamily: F.displayBold, fontSize: 27, color: C.ink, letterSpacing: -0.4 },
  icon: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.leafSoft, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
});
