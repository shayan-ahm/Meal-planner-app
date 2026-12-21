import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { listModel } from '../../lib/logic';
import { useStore } from '../../lib/store';
import { C, F } from '../../ui/theme';
import { t } from '../../i18n';

type IconName = keyof typeof Ionicons.glyphMap;

/** The tab you're on gets a soft green pill and a filled icon, so it's clear at a glance. */
function TabIcon({ focused, color, on, off }: { focused: boolean; color: string; on: IconName; off: IconName }) {
  return (
    <View style={[s.pill, focused && s.pillOn]}>
      <Ionicons name={focused ? on : off} color={color} size={22} />
    </View>
  );
}

function TabLabel({ focused, color, children }: { focused: boolean; color: string; children: string }) {
  return <Text style={[s.label, { color }, focused && s.labelOn]} numberOfLines={1}>{children}</Text>;
}

export default function TabsLayout() {
  const { state } = useStore();
  const toGet = listModel(state).toGet;
  const toCook = state.plan.filter((p) => !p.cooked).length;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.leaf,
        tabBarInactiveTintColor: C.muted,
        tabBarStyle: { backgroundColor: C.bg, borderTopColor: C.line },
        tabBarLabel: ({ focused, color, children }) => <TabLabel focused={focused} color={color as string}>{children}</TabLabel>,
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('My meals'),
          // Shows how many chosen meals are still to cook, like the grocery count.
          tabBarBadge: toCook || undefined,
          tabBarBadgeStyle: { backgroundColor: C.leaf, color: C.leafInk, fontSize: 11 },
          tabBarIcon: ({ focused, color }) => <TabIcon focused={focused} color={color as string} on="restaurant" off="restaurant-outline" />,
        }}
      />
      <Tabs.Screen
        name="recipes"
        options={{ title: t('Recipes'), tabBarIcon: ({ focused, color }) => <TabIcon focused={focused} color={color as string} on="book" off="book-outline" /> }}
      />
      <Tabs.Screen
        name="list"
        options={{
          title: t('Grocery list'),
          tabBarBadge: toGet || undefined,
          tabBarBadgeStyle: { backgroundColor: C.warn, fontSize: 11 },
          tabBarIcon: ({ focused, color }) => <TabIcon focused={focused} color={color as string} on="cart" off="cart-outline" />,
        }}
      />
    </Tabs>
  );
}

const s = StyleSheet.create({
  pill: { width: 56, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  pillOn: { backgroundColor: '#D3F0DD' },
  label: { fontFamily: F.medium, fontSize: 12, marginTop: 2 },
  labelOn: { fontFamily: F.semibold },
});
