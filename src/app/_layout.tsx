import { Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { loadConfig } from '@/storage/useConfig';
import { navigationTheme } from '@/ui/theme';

export default function RootLayout() {
  const scheme = useColorScheme();
  useEffect(() => {
    void loadConfig();
  }, []);
  return (
    <ThemeProvider value={navigationTheme(scheme)}>
      <Stack screenOptions={{ headerShadowVisible: false }}>
        <Stack.Screen name="index" options={{ title: 'Garmin Bridge' }} />
        <Stack.Screen name="settings" options={{ title: 'Home Assistant' }} />
        <Stack.Screen name="focus" options={{ title: 'Focus sync' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
