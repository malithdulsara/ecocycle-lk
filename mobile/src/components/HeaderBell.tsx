import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { notificationApi } from '@/api/notificationApi';
import { colors } from '@/theme';

// Bell in the top bar with the number of unread notifications
export function HeaderBell() {
  const router = useRouter();
  const [count, setCount] = useState(0);

  // Check again every time the screen is shown
  useFocusEffect(
    useCallback(() => {
      notificationApi
        .countUnread()
        .then(setCount)
        .catch(() => setCount(0));
    }, []),
  );

  return (
    <Pressable
      onPress={() => router.push('/notifications')}
      style={styles.button}
      accessibilityLabel={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
      testID="header-bell"
    >
      <Ionicons name="notifications-outline" size={24} color={colors.slate700} />
      {count > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{count > 99 ? '99+' : count}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { padding: 8, marginRight: 8 },
  badge: {
    position: 'absolute',
    top: 2,
    right: 0,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.red600,
  },
  badgeText: { color: colors.white, fontSize: 11, fontWeight: '700' },
});