import { useCallback, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRouter } from 'expo-router';
import { notificationApi } from '@/api/notificationApi';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorBox, Loading } from '@/components/States';
import { useApiData } from '@/hooks/useApiData';
import { colors, radius } from '@/theme';
import type { AppNotification } from '@/types/notification';
import { timeAgo } from '@/utils/format';
import { NOTIFICATION_ICONS, appScreenFor } from '@/utils/labels';

type Href = Parameters<ReturnType<typeof useRouter>['push']>[0];

// Every update about my collections, requests, complaints and points
export default function NotificationsScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { data, setData, loading, refreshing, error, reload, refresh } = useApiData(notificationApi.getMine, []);
  const hasUnread = data.some((n) => !n.read);

  const markAllRead = useCallback(() => {
    void notificationApi.markAllRead().then(() => setData((list) => list.map((n) => ({ ...n, read: true }))));
  }, [setData]);

  // "Read all" on the right of the top bar
  const headerRight = useCallback(
    () =>
      hasUnread ? (
        <Pressable onPress={markAllRead} style={styles.headerButton}>
          <Text style={styles.headerText}>Read all</Text>
        </Pressable>
      ) : null,
    [hasUnread, markAllRead],
  );
  useEffect(() => {
    navigation.setOptions({ headerRight });
  }, [navigation, headerRight]);

  function open(notification: AppNotification) {
    if (!notification.read) {
      setData((list) => list.map((n) => (n.id === notification.id ? { ...n, read: true } : n)));
      void notificationApi.markRead(notification.id);
    }
    const screen = appScreenFor(notification.link);
    if (screen) {
      router.push(screen as Href);
    }
  }

  if (loading) {
    return <Loading />;
  }
  if (error) {
    return <ErrorBox message={error} onRetry={reload} />;
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      {data.length === 0 && (
        <EmptyState icon="notifications-off" title="Nothing yet" message="Updates about your requests and collections show here." />
      )}
      <View style={styles.list}>
        {data.map((notification) => {
          const look = NOTIFICATION_ICONS[notification.type];
          return (
            <Pressable
              key={notification.id}
              onPress={() => open(notification)}
              style={({ pressed }) => [styles.item, !notification.read && styles.unread, pressed && styles.pressed]}
              testID="notification-item"
            >
              <View style={[styles.icon, { backgroundColor: look.background }]}>
                <Ionicons name={look.icon} size={18} color={look.color} />
              </View>
              <View style={styles.text}>
                <View style={styles.titleRow}>
                  <Text style={[styles.title, !notification.read && styles.bold]}>{notification.title}</Text>
                  <Text style={styles.time}>{timeAgo(notification.createdAt)}</Text>
                </View>
                <Text style={styles.message}>{notification.message}</Text>
              </View>
              {!notification.read && <View style={styles.dot} />}
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerButton: { paddingHorizontal: 12, paddingVertical: 6 },
  headerText: { color: colors.brand700, fontWeight: '600', fontSize: 15 },
  list: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.slate200,
    overflow: 'hidden',
  },
  item: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  unread: { backgroundColor: colors.brand50 },
  pressed: { opacity: 0.6 },
  icon: { width: 36, height: 36, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  title: { flex: 1, fontSize: 14, fontWeight: '500', color: colors.slate900 },
  bold: { fontWeight: '700' },
  time: { fontSize: 12, color: colors.slate400 },
  message: { fontSize: 14, color: colors.slate600 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand500, marginTop: 6 },
});