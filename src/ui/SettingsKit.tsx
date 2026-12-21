// Pieces shared by Settings and Advanced: icon cards, chip rows, small headings and segment toggles.
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tap } from './kit';
import { C, F, shadow, ls } from './theme';

export type IconName = keyof typeof Ionicons.glyphMap;

export function Card({ icon, title, hint, children }: { icon: IconName; title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={s.card}>
      <View style={s.cardHead}>
        <View style={s.icon}><Ionicons name={icon} size={18} color={C.leaf} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.cardTitle} accessibilityRole="header">{title}</Text>
          {!!hint && <Text style={s.hint}>{hint}</Text>}
        </View>
      </View>
      {children}
    </View>
  );
}

export const Chips = ({ children }: { children: ReactNode }) => <View style={s.chips}>{children}</View>;
export const Sub = ({ children }: { children: ReactNode }) => <Text style={s.sub}>{children}</Text>;

/** Two to five options side by side, one picked. */
export function Segments<V extends string | number>({ value, options, onChange }: { value: V; options: [V, string][]; onChange: (v: V) => void }) {
  return (
    <View style={s.seg}>
      {options.map(([v, l]) => {
        const on = v === value;
        return (
          <Pressable key={String(v)} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { tap(); onChange(v); }} style={[s.segItem, on && s.segOn]}>
            <Text style={[s.segText, on && s.segTextOn]} numberOfLines={1}>{l}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

const s = StyleSheet.create({
  card: { backgroundColor: C.bg, borderRadius: 18, padding: 16, gap: 12, ...shadow },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.leafSoft, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontFamily: F.display, fontSize: 18, lineHeight: 22, color: C.ink },
  hint: { fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.muted, marginTop: 1 },
  sub: { fontFamily: F.semibold, fontSize: 12, letterSpacing: ls(0.6), textTransform: 'uppercase', color: C.muted, marginBottom: -4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  seg: { flexDirection: 'row', backgroundColor: C.surface, borderRadius: 10, padding: 2, borderWidth: 1, borderColor: C.line },
  segItem: { flex: 1, paddingVertical: 6, paddingHorizontal: 4, borderRadius: 8, alignItems: 'center' },
  segOn: { backgroundColor: C.leaf },
  segText: { fontFamily: F.medium, fontSize: 13, color: C.ink },
  segTextOn: { color: C.leafInk, fontFamily: F.semibold },
});
