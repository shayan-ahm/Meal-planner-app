import { BricolageGrotesque_600SemiBold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { useFonts } from 'expo-font';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { setAnalyticsEnabled, startAnalytics } from '../lib/analytics';
import { ProProvider } from '../lib/premium';
import { StoreProvider, useStore } from '../lib/store';
import { C, F } from '../ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Root() {
  const { ready, state } = useStore();
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_600SemiBold, BricolageGrotesque_800ExtraBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold,
  });
  const go = ready && (fontsLoaded || !!fontError);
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
        <Stack.Screen name="preferences" options={{ presentation: 'modal', title: 'Settings' }} />
        <Stack.Screen name="filter" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="favourites" options={{ title: 'Favourites', headerBackTitle: 'Recipes' }} />
        <Stack.Screen name="have" options={{ title: 'What I have', headerBackTitle: 'Recipes' }} />
        <Stack.Screen name="welcome" options={{ presentation: 'fullScreenModal', headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="saved" options={{ presentation: 'modal', title: 'Saved plans' }} />
        <Stack.Screen name="past" options={{ presentation: 'modal', title: 'Past meals' }} />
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
