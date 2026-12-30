import { usePreferences } from '@/store/preferences-store';
import { authClient, consumePostAuthRedirect, getAuthUser } from '@/lib/auth';
import { useExpenseDraftStore } from '@/store/expense-draft-store';
import { useFinanceStore } from '@/store/finance-store';
import {
    DarkTheme,
    DefaultTheme,
    Stack,
    ThemeProvider,
    useRouter,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { FinanceDataProvider } from '@/components/providers/finance-data-provider';
import { financePalettes } from '@/constants/finance-theme';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const router = useRouter();
  const colorScheme = useAppColorScheme();
  const currentAccount = useRef<string | null | undefined>(undefined);
  const [account, setAccount] = useState<string | null | undefined>(undefined);
  useEffect(() => { void usePreferences.getState().load().catch(() => {}); }, []);
  useEffect(() => {
    if (account) {
      const next = consumePostAuthRedirect();
      if (next) router.replace(next as any);
    }
  }, [account, router]);
  useEffect(() => {
    let alive = true;
    const change = (id: string | null) => {
      if (!alive || currentAccount.current === id) return;
      currentAccount.current = id;
      useFinanceStore.getState().reset();
      useExpenseDraftStore.getState().resetDraft();
      setAccount(id);
    };
    void getAuthUser()
      .then((user) => {
        if (currentAccount.current === undefined) change(user?.id ?? null);
      })
      .catch(() => change(null));
    const subscription = authClient?.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'PASSWORD_RECOVERY')
          change(session?.user.id ?? null);
      },
    );
    return () => {
      alive = false;
      subscription?.data.subscription.unsubscribe();
    };
  }, []);
  if (account === undefined)
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: financePalettes[colorScheme].background,
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator />
      </View>
    );

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <FinanceDataProvider key={account ?? 'signed-out'} userId={account}>
        <Stack
          screenOptions={{
            headerShown: false,
            orientation: 'default',
            contentStyle: { backgroundColor: financePalettes[colorScheme].background },
          }}
        >
          <Stack.Protected guard={Boolean(account)}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="settings" />
            <Stack.Screen name="transactions" />
            <Stack.Screen name="workspaces" />
            <Stack.Screen name="transaction-detail" />
            <Stack.Screen name="reports" />
            <Stack.Screen name="categories" />
            <Stack.Screen name="stellar" />
            <Stack.Screen name="receipt" />
            <Stack.Screen name="expense-add" />
            <Stack.Screen
              name="receipt-camera"
              options={{ presentation: 'fullScreenModal' }}
            />
          </Stack.Protected>
          <Stack.Protected guard={!account}>
            <Stack.Screen name="onboarding" />
          </Stack.Protected>
          <Stack.Screen name="auth/callback" />
          <Stack.Screen name="reset-password" />
        </Stack>
      </FinanceDataProvider>
    </ThemeProvider>
  );
}
