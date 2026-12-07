import { type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useColors } from '@/ui/theme';

export function Card({ children }: { children: ReactNode }) {
  const c = useColors();
  return <View style={{ backgroundColor: c.card, borderRadius: 14, padding: 16, gap: 8, borderColor: c.border, borderWidth: 1 }}>{children}</View>;
}

export function Heading({ children }: { children: ReactNode }) {
  const c = useColors();
  return <Text style={{ color: c.text, fontSize: 17, fontWeight: '600' }}>{children}</Text>;
}

export function Body({ children, muted }: { children: ReactNode; muted?: boolean }) {
  const c = useColors();
  return <Text style={{ color: muted ? c.subtext : c.text, fontSize: 15 }}>{children}</Text>;
}

export function Button({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={{ backgroundColor: c.accent, opacity: disabled ? 0.5 : 1, borderRadius: 10, paddingVertical: 12, alignItems: 'center' }}
    >
      <Text style={{ color: c.accentText, fontSize: 16, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}
