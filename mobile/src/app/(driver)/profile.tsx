import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/auth/useAuth';
import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { ListRow } from '@/components/ListRow';
import { Screen } from '@/components/Screen';
import { API_URL } from '@/config';
import { canUsePush } from '@/notifications/push';
import { colors } from '@/theme';
import { canTrackInBackground } from '@/tracking/routeTracking';

// Driver: who is logged in, settings and logout
export default function DriverProfileScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  function confirmLogout() {
    Alert.alert('Log out?', 'If a route is in progress, location sharing stops.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => void logout() },
    ]);
  }

  return (
    <Screen>
      <Card>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.fullName.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.name}>{user?.fullName}</Text>
        <Text style={styles.muted}>Driver · {user?.email}</Text>
        <Text style={styles.muted}>{user?.phone ?? 'No phone number'}</Text>
      </Card>

      <Card style={styles.menu}>
        <ListRow icon="notifications" title="Notifications" onPress={() => router.push('/notifications')} />
        <ListRow
          icon="settings"
          title="Notification settings"
          subtitle={canUsePush() ? 'Push, email and SMS' : 'Email and SMS (push needs the installed app)'}
          onPress={() => router.push('/notification-settings')}
        />
      </Card>

      <Text style={styles.note}>
        {canTrackInBackground()
          ? 'Location: sent in the background while a route is in progress.'
          : 'Location: sent only while the app is open (Expo Go). The installed app also sends in the background.'}
      </Text>

      <AppButton title="Log out" icon="log-out" variant="danger" onPress={confirmLogout} />
      <Text style={styles.server}>Server: {API_URL}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.sky50,
  },
  avatarText: { fontSize: 22, fontWeight: '700', color: colors.sky600 },
  name: { fontSize: 18, fontWeight: '700', color: colors.slate900 },
  muted: { fontSize: 14, color: colors.slate500 },
  menu: { paddingVertical: 4, gap: 0 },
  note: { fontSize: 13, color: colors.slate500, textAlign: 'center' },
  server: { fontSize: 12, color: colors.slate400, textAlign: 'center' },
});