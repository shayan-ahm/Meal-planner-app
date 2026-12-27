// A simple drag slider with steps. Uses plain touch handlers, so it needs no native module.
import { useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { C, RTL } from './theme';

export function Slider({ value, min, max, step, onChange, disabled, label }: {
  value: number; min: number; max: number; step: number; onChange: (v: number) => void; disabled?: boolean; label: string; // disabled only dims it: touching it still sets a value
}) {
  const [w, setW] = useState(0);
  const start = useRef({ loc: 0, page: 0 });
  // Right to left, the slider fills from the right, so touches count from there.
  const toValue = (x: number) => {
    const f = w ? Math.min(1, Math.max(0, (RTL ? w - x : x) / w)) : 0;
    return Math.round((min + f * (max - min)) / step) * step;
  };
  const move = (x: number) => { const v = toValue(x); if (v !== value) onChange(v); };
  // Plain responder props: tap anywhere on the line, or drag.
  const handlers = {
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponder: () => true,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (e: GestureResponderEvent) => {
      start.current = { loc: e.nativeEvent.locationX, page: e.nativeEvent.pageX };
      onChange(toValue(e.nativeEvent.locationX));
    },
    onResponderMove: (e: GestureResponderEvent) => move(start.current.loc + e.nativeEvent.pageX - start.current.page),
  };
  const f = (Math.min(max, Math.max(min, value)) - min) / (max - min);
  return (
    <View
      accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min, max, now: value }}
      onAccessibilityAction={(e) => onChange(Math.min(max, Math.max(min, value + (e.nativeEvent.actionName === 'increment' ? step : -step))))}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      style={[s.hit, disabled && { opacity: 0.35 }]} onLayout={(e) => setW(e.nativeEvent.layout.width)} {...handlers}>
      <View pointerEvents="none" style={s.track}>
        <View style={[s.fill, { width: `${f * 100}%` }]} />
      </View>
      <View pointerEvents="none" style={[s.thumb, { left: f * w - 12 }]} />
    </View>
  );
}

const s = StyleSheet.create({
  hit: { height: 32, justifyContent: 'center', marginHorizontal: 12 },
  track: { height: 6, borderRadius: 3, backgroundColor: C.line, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: C.leaf },
  thumb: { position: 'absolute', top: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff', borderWidth: 2, borderColor: C.leaf, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
});
