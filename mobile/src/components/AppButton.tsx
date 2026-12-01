import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '@/theme';
import type { IconName } from '@/utils/labels';

type Variant = 'primary' | 'secondary' | 'danger';

interface Props {
  title: string;
  onPress: () => void;
  variant?: Variant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const VARIANTS: Record<Variant, { background: string; text: string; border: string }> = {
  primary: { background: colors.brand600, text: colors.white, border: colors.brand600 },
  secondary: { background: colors.white, text: colors.slate700, border: colors.slate300 },
  danger: { background: colors.white, text: colors.red600, border: colors.slate300 },
};

export function AppButton({ title, onPress, variant = 'primary', icon, loading = false, disabled = false, style }: Readonly<Props>) {
  const look = VARIANTS[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: look.background, borderColor: look.border },
        (pressed || inactive) && styles.dim,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={look.text} />
      ) : (
        icon && <Ionicons name={icon} size={18} color={look.text} />
      )}
      <Text style={[styles.text, { color: look.text }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  dim: { opacity: 0.6 },
  text: { fontSize: 15, fontWeight: '600' },
});