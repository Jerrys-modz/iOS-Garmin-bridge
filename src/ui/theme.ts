import { DarkTheme, DefaultTheme } from 'expo-router';
import { useColorScheme, type ColorSchemeName } from 'react-native';

export interface Palette {
  background: string;
  card: string;
  text: string;
  subtext: string;
  border: string;
  accent: string;
  accentText: string;
  danger: string;
}

const LIGHT: Palette = {
  background: '#f2f3f5',
  card: '#ffffff',
  text: '#111418',
  subtext: '#6b7280',
  border: '#e3e5e8',
  accent: '#0a84ff',
  accentText: '#ffffff',
  danger: '#d92d20',
};

const DARK: Palette = {
  background: '#0e1215',
  card: '#1e2328',
  text: '#f1f3f4',
  subtext: '#9aa3ab',
  border: '#2c3238',
  accent: '#3d9bff',
  accentText: '#0b0f12',
  danger: '#ff6b5e',
};

export const palette = (scheme: ColorSchemeName | null | undefined): Palette => (scheme === 'dark' ? DARK : LIGHT);

export function useColors(): Palette {
  return palette(useColorScheme());
}

export function navigationTheme(scheme: ColorSchemeName | null | undefined) {
  const p = palette(scheme);
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: { ...base.colors, background: p.background, card: p.card, text: p.text, border: p.border, primary: p.accent },
  };
}
