// Small building blocks shared by every screen.
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PHOTOS } from '../data/photos';
import { track } from '../lib/analytics';
import { actions, useStore } from '../lib/store';
import type { Recipe } from '../lib/types';
import { C, F, ls } from './theme';
import { t, tn } from '../i18n';
import { rName } from '../lib/logic';

export const tap = () => { Haptics.selectionAsync().catch(() => {}); };

type TProps = TextProps & { style?: StyleProp<TextStyle>; children?: ReactNode };
export const T = ({ style, ...p }: TProps) => <Text {...p} style={[s.body, style]} />;
export const H1 = ({ style, ...p }: TProps) => <Text {...p} accessibilityRole="header" style={[s.h1, style]} />;
export const H2 = ({ style, ...p }: TProps) => <Text {...p} accessibilityRole="header" style={[s.h2, style]} />;
export const H3 = ({ style, ...p }: TProps) => <Text {...p} accessibilityRole="header" style={[s.h3, style]} />;
export const Muted = ({ style, ...p }: TProps) => <Text {...p} style={[s.body, s.muted, style]} />;
export const Label = ({ style, ...p }: TProps) => <Text {...p} style={[s.label, style]} />;

type BtnProps = {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'ghost' | 'link';
  big?: boolean;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  accessibilityLabel?: string;
};
export function Button({ title, onPress, kind = 'primary', big, style, disabled, accessibilityLabel }: BtnProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [
        s.btn,
        kind === 'ghost' && s.btnGhost,
        kind === 'link' && s.btnLink,
        big && s.btnBig,
        (pressed || disabled) && { opacity: 0.7 },
        style,
      ]}
    >
      <Text style={[s.btnText, kind !== 'primary' && { color: kind === 'link' ? C.leaf : C.ink }, big && { fontSize: 16 }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, onPress, style }: { label: string; on?: boolean; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      onPress={() => { tap(); onPress(); }}
      style={[s.chip, on && s.chipOn, style]}
    >
      <Text style={[s.chipText, on && { color: C.leafInk }]}>{label}</Text>
    </Pressable>
  );
}

export function Stepper({ value, label, onChange, min = 1, max = 12, compact }: { value: number; label: string; onChange: (v: number) => void; min?: number; max?: number; compact?: boolean }) {
  return (
    <View style={s.stepper}>
      <Pressable accessibilityLabel={t('Fewer')} hitSlop={6} style={s.stepBtn} onPress={() => { tap(); onChange(Math.max(min, value - 1)); }}>
        <Text style={s.stepSign}>−</Text>
      </Pressable>
      <Text style={[s.stepText, compact && { minWidth: 26 }]}>{label}</Text>
      <Pressable accessibilityLabel={t('More')} hitSlop={6} style={s.stepBtn} onPress={() => { tap(); onChange(Math.min(max, value + 1)); }}>
        <Text style={s.stepSign}>+</Text>
      </Pressable>
    </View>
  );
}

/** The recipe's one helpful tip, as a soft green card. */
export function ChefTip({ text }: { text: string }) {
  if (!text) return null;
  return (
    <View style={s.chefTip}>
      <Text style={s.chefTipLabel}>{t('Chef’s tip')}</Text>
      <Text style={s.chefTipText}>{text}</Text>
    </View>
  );
}

export function Tag({ label, alt }: { label: string; alt?: boolean }) {
  return <Text style={[s.tag, alt && { backgroundColor: '#FFF4D6' }]}>{t(label)}</Text>;
}

export function Photo({ r, style }: { r: Recipe; style: StyleProp<any> }) {
  const src = PHOTOS[r.id];
  if (!src) return <View style={[style, { backgroundColor: r.c || C.leafSoft }]} />;
  return <Image source={src} style={style} contentFit="cover" transition={150} accessibilityLabel={rName(r)} />;
}

/** Favourite toggle used on cards and lists: a heart that fills red. */
export function Heart({ id, from, size = 20, style, onPhoto }: { id: string; from: string; size?: number; style?: StyleProp<ViewStyle>; onPhoto?: boolean }) {
  const { state, update } = useStore();
  const on = state.favs.includes(id);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(on ? 'Remove from favourites' : 'Add to favourites')}
      accessibilityState={{ selected: on }}
      hitSlop={8}
      onPress={() => { tap(); track('favourite_toggled', { recipe: id, on: !on, from }); update(actions.toggleFav(id)); }}
      style={({ pressed }) => [style, pressed && { transform: [{ scale: 0.88 }] }]}
    >
      <Ionicons name={on ? 'heart' : 'heart-outline'} size={size} color={on ? C.warn : onPhoto ? '#fff' : C.ink} style={onPhoto ? s.heartShadow : undefined} />
    </Pressable>
  );
}

export const servingsLabel = (n: number) => tn(n, '{n} serving', '{n} servings');

const s = StyleSheet.create({
  chefTip: { backgroundColor: C.leafSoft, borderRadius: 12, padding: 12, gap: 2 },
  chefTipLabel: { fontFamily: F.semibold, fontSize: 12, letterSpacing: ls(0.5), textTransform: 'uppercase', color: C.leaf },
  chefTipText: { fontFamily: F.body, fontSize: 15, lineHeight: 21, color: C.ink },
  heartShadow: { textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
  body: { fontFamily: F.body, fontSize: 15, lineHeight: 21, color: C.ink },
  muted: { color: C.muted, fontSize: 13, lineHeight: 18 },
  h1: { fontFamily: F.displayBold, fontSize: 26, color: C.ink, letterSpacing: ls(-0.4) },
  h2: { fontFamily: F.display, fontSize: 20, lineHeight: 25, color: C.ink },
  h3: { fontFamily: F.display, fontSize: 16, lineHeight: 21, color: C.ink },
  label: { fontFamily: F.semibold, fontSize: 11, letterSpacing: ls(0.9), textTransform: 'uppercase', color: C.muted },
  btn: { backgroundColor: C.leaf, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  btnGhost: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  btnLink: { backgroundColor: 'transparent', paddingVertical: 8 },
  btnBig: { paddingVertical: 15 },
  btnText: { fontFamily: F.semibold, fontSize: 15, color: C.leafInk },
  chip: { borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: 99, paddingVertical: 6, paddingHorizontal: 12 },
  chipOn: { backgroundColor: C.leaf, borderColor: C.leaf },
  chipText: { fontFamily: F.medium, fontSize: 13, color: C.ink },
  stepper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.line, borderRadius: 99, backgroundColor: C.bg },
  stepBtn: { width: 36, height: 34, alignItems: 'center', justifyContent: 'center' },
  stepSign: { fontSize: 20, color: C.ink, lineHeight: 22 },
  stepText: { fontFamily: F.semibold, fontSize: 13, minWidth: 74, textAlign: 'center', color: C.ink },
  tag: { fontFamily: F.semibold, fontSize: 11, color: C.ink, backgroundColor: C.leafSoft, borderRadius: 99, paddingVertical: 2, paddingHorizontal: 8, overflow: 'hidden' },
});
