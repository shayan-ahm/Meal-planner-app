// Favourites: every meal the person hearted, in one place.
import { router } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { recipe } from '../lib/logic';
import { useStore } from '../lib/store';
import { Button, Muted } from '../ui/kit';
import { RecipeCard } from '../ui/RecipeCard';
import { C, F } from '../ui/theme';
import { t } from '../i18n';

export default function Favourites() {
  const { state } = useStore();
  // Newest hearts first.
  const list = [...state.favs].reverse().map((id) => recipe(id)).filter(Boolean) as NonNullable<ReturnType<typeof recipe>>[];
  return (
    <FlatList
      style={{ backgroundColor: C.bg }}
      data={list}
      keyExtractor={(r) => r.id}
      numColumns={2}
      columnWrapperStyle={{ gap: 10 }}
      contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 40 }}
      ListEmptyComponent={
        <View style={s.empty}>
          <Text style={{ fontSize: 32 }}>♡</Text>
          <Text style={s.title}>{t('No favourites yet')}</Text>
          <Muted style={{ textAlign: 'center' }}>{t('Tap the heart on any recipe and it will be kept here.')}</Muted>
          <Button title={t('Browse recipes')} kind="ghost" onPress={() => router.back()} />
        </View>
      }
      renderItem={({ item, index }) => (
        <>
          <RecipeCard r={item} />
          {index === list.length - 1 && list.length % 2 === 1 && <View style={{ flex: 1 }} />}
        </>
      )}
    />
  );
}

const s = StyleSheet.create({
  empty: { alignItems: 'center', gap: 8, paddingVertical: 40, paddingHorizontal: 24 },
  title: { fontFamily: F.display, fontSize: 18, color: C.ink },
});
