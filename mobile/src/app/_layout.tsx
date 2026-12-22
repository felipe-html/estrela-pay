import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { ToastHost } from '@/components/toast';
import { FlowProvider } from '@/flows';
import { store, useHydrated } from '@/state';
import { colors } from '@/theme';

void SplashScreen.preventAutoHideAsync();

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.background,
    card: colors.background,
    border: colors.line,
    primary: colors.primary,
    text: colors.text,
  },
};

export default function RootLayout() {
  const hydrated = useHydrated();

  useEffect(() => {
    void store.hydrate();
  }, []);

  useEffect(() => {
    if (hydrated) SplashScreen.hide();
  }, [hydrated]);

  // A splash cobre este instante: nenhuma tela aparece com os dados padrão.
  if (!hydrated) return null;

  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <FlowProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </FlowProvider>
      <ToastHost />
    </ThemeProvider>
  );
}
