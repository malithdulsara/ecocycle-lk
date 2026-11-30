import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/theme';
import type { IconName } from '@/utils/labels';
import { AppButton } from './AppButton';

// Spinner in the middle of the screen
export function Loading() {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.brand600} />
    </View>
  );
}

// Icon + text when a list is empty
export function EmptyState({ icon, title, message }: Readonly<{ icon: IconName; title: string; message: string }>) {
  return (
    <View style={styles.empty}>
      <View style={styles.iconBox}>
        <Ionicons name={icon} size={28} color={colors.brand600} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

// The API call failed: show why, with a "Try again" button
export function ErrorBox({ message, onRetry }: Readonly<{ message: string; onRetry: () => void }>) {
  return (
    <View style={styles.error}>
      <Ionicons name="cloud-offline" size={28} color={colors.red600} />
      <Text style={styles.message}>{message}</Text>
      <AppButton title="Try again" variant="secondary" icon="refresh" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.slate50 },
  empty: { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 24, gap: 8 },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand50,
    marginBottom: 4,
  },
  title: { fontSize: 17, fontWeight: '600', color: colors.slate900 },
  message: { fontSize: 14, color: colors.slate500, textAlign: 'center' },
  error: { alignItems: 'center', padding: 24, gap: 12 },
});