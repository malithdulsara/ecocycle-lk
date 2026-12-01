import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '@/theme';
import type { IconName } from '@/utils/labels';

interface Props {
  icon: IconName;
  iconColor?: string;
  iconBackground?: string;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
}

// One row with an icon, two lines of text and a chevron (menus and lists)
export function ListRow({
  icon,
  iconColor = colors.brand600,
  iconBackground = colors.brand50,
  title,
  subtitle,
  right,
  onPress,
}: Readonly<Props>) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={[styles.icon, { backgroundColor: iconBackground }]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {right}
      {onPress && <Ionicons name="chevron-forward" size={18} color={colors.slate400} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  pressed: { opacity: 0.6 },
  icon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontWeight: '600', color: colors.slate900 },
  subtitle: { fontSize: 13, color: colors.slate500 },
});