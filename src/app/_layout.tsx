import { router, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { readDemoMode } from '@/demo';
import { loadConfig } from '@/storage/useConfig';
import { navigationTheme } from '@/ui/theme';
import { useWatchService } from '@/watch/useWatchService';

export default function RootLayout() {
  const scheme = useColorScheme();
  useWatchService();
  useEffect(() => {
    void loadConfig();
    // CI screenshots: open the screen named in the demo-mode file.
    const demo = readDemoMode();
    if (demo && demo !== 'home') router.push(`/${demo}`);
  }, []);
  return (
    <ThemeProvider value={navigationTheme(scheme)}>
      <Stack screenOptions={{ headerShadowVisible: false }}>
        <Stack.Screen name="index" options={{ title: 'Garmin Bridge' }} />
        <Stack.Screen name="settings" options={{ title: 'Home Assistant' }} />
        <Stack.Screen name="watch" options={{ title: 'Watch' }} />
        <Stack.Screen name="focus" options={{ title: 'Focus sync' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
