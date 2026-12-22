import { BricolageGrotesque_600SemiBold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Vazirmatn_400Regular, Vazirmatn_500Medium, Vazirmatn_600SemiBold, Vazirmatn_800ExtraBold } from '@expo-google-fonts/vazirmatn';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
import * as Updates from 'expo-updates';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { DevSettings, I18nManager, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { setAnalyticsEnabled, startAnalytics } from '../lib/analytics';
import { ProProvider } from '../lib/premium';
import { saveNow, StoreProvider, useStore } from '../lib/store';
import { deviceLang, isRtl, t } from '../i18n';
import { C, F, RTL } from '../ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Fonts: the usual ones, or Vazirmatn for Persian and Arabic letters.
const FONTS: Record<string, number> = RTL
  ? { Vazirmatn_400Regular, Vazirmatn_500Medium, Vazirmatn_600SemiBold, Vazirmatn_800ExtraBold }
  : { BricolageGrotesque_600SemiBold, BricolageGrotesque_800ExtraBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold };

const FLIPPED = 'mealset.rtlFlip';
/**
 * Farsi and Arabic read right to left, so the whole layout mirrors. The phone can only switch
 * that when the app starts, so Mealset saves and restarts itself once (never twice in a row).
 */
function useRtl(ready: boolean, lang: string | undefined, save: () => Promise<void>) {
  const want = isRtl(lang ? (lang as never) : deviceLang());
  const [flipping, setFlipping] = useState(false);
  const saveRef = useRef(save);
  useEffect(() => { saveRef.current = save; });
  useEffect(() => {
    if (!ready || Platform.OS === 'web') return;
    if (I18nManager.isRTL === want) return;
    let gone = false;
    (async () => {
      const last = Number(await AsyncStorage.getItem(FLIPPED).catch(() => null)) || 0;
      if (Date.now() - last < 20000) return; // just restarted for this: carry on rather than loop
      setFlipping(true);
      await saveRef.current();
      await AsyncStorage.setItem(FLIPPED, String(Date.now())).catch(() => {});
      I18nManager.allowRTL(want);
      I18nManager.forceRTL(want);
      if (gone) return;
      try { await Updates.reloadAsync(); } catch { DevSettings.reload(); }
    })();
    return () => { gone = true; };
  }, [ready, want]);
  // On the web, the page direction does the mirroring.
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.documentElement.dir = want ? 'rtl' : 'ltr';
  }, [want]);
  return flipping;
}

function Root() {
  const { ready, state } = useStore();
  const [fontsLoaded, fontError] = useFonts(FONTS);
  const flipping = useRtl(ready, state.lang, () => saveNow(state));
  const go = ready && (fontsLoaded || !!fontError) && !flipping;
  useEffect(() => { if (go) SplashScreen.hideAsync().catch(() => {}); }, [go]);
  // Anonymous usage stats start once the saved state (including the on/off switch) is loaded.
  const statsOn = state.analytics !== false;
  useEffect(() => {
    if (!ready) return;
    startAnalytics(statsOn, {
      meals_in_plan: state.plan.length,
      meals_cooked_total: state.cooks || 0,
      favourites: state.favs.length,
      saved_plans: state.saved.length,
    });
    // Only the first load matters here; later switch changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  useEffect(() => { if (ready) setAnalyticsEnabled(statsOn); }, [ready, statsOn]);
  if (!go) return null;
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: C.bg },
          headerTintColor: C.leaf,
          headerTitleStyle: { fontFamily: F.display, color: C.ink },
          headerShadowVisible: false,
          headerStyle: { backgroundColor: C.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="recipe/[id]" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="cook/[id]" options={{ presentation: 'fullScreenModal', headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="meal-prep" options={{ presentation: 'modal', title: t('Meal prep') }} />
        <Stack.Screen name="prep" options={{ presentation: 'fullScreenModal', headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="preferences" options={{ presentation: 'modal', title: t('Settings') }} />
        <Stack.Screen name="filter" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="favourites" options={{ title: t('Favourites'), headerBackTitle: t('Recipes') }} />
        <Stack.Screen name="have" options={{ title: t('Use what I have'), headerBackTitle: t('Recipes') }} />
        <Stack.Screen name="welcome" options={{ presentation: 'fullScreenModal', headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="saved" options={{ presentation: 'modal', title: t('Saved plans') }} />
        <Stack.Screen name="past" options={{ presentation: 'modal', title: t('Past meals') }} />
        <Stack.Screen name="stats" options={{ presentation: 'modal', title: t('Your cooking') }} />
        <Stack.Screen name="glance" options={{ presentation: 'modal', title: t('At a glance') }} />
        <Stack.Screen name="pro" options={{ presentation: 'modal', headerShown: false }} />
      </Stack>
    </>
  );
}

export default function Layout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <ProProvider>
          <Root />
        </ProProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
