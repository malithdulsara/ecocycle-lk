import { StyleSheet, Text, View } from 'react-native';
import type { BadgeStyle } from '@/utils/labels';

// Small coloured status label, e.g. "Pending"
export function Badge({ style }: Readonly<{ style: BadgeStyle }>) {
  return (
    <View style={[styles.badge, { backgroundColor: style.background }]}>
      <Text style={[styles.text, { color: style.color }]}>{style.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  text: { fontSize: 12, fontWeight: '600' },
});