import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { colors } from '@/theme';

interface Props {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void; // pull down to refresh
  scroll?: boolean;
}

// Grey page background with padding. Scrolls by default.
export function Screen({ children, refreshing = false, onRefresh, scroll = true }: Readonly<Props>) {
  if (!scroll) {
    return <View style={[styles.page, styles.content]}>{children}</View>;
  }
  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      // iPhone (iOS 26): the top bar is see-through, so start the content below it
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand600} />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.slate50 },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
});