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

// Who is logged in, links to the other screens, and logout
export default function AccountScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  function confirmLogout() {
    Alert.alert('Log out?', 'You will need your password to log in again.', [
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
        <Text style={styles.muted}>{user?.email}</Text>
        <Text style={styles.muted}>{user?.phone ?? 'No phone number'}</Text>
      </Card>

      <Card style={styles.menu}>
        <ListRow icon="alert-circle" title="My complaints" subtitle="Report and follow problems" onPress={() => router.push('/complaints')} />
        <ListRow icon="notifications" title="Notifications" onPress={() => router.push('/notifications')} />
        <ListRow
          icon="settings"
          title="Notification settings"
          subtitle={canUsePush() ? 'Push, email and SMS' : 'Email and SMS (push needs the installed app)'}
          onPress={() => router.push('/notification-settings')}
        />
        <ListRow icon="gift" title="Rewards and vouchers" onPress={() => router.push('/rewards')} />
        <ListRow icon="receipt" title="Recycling receipts" onPress={() => router.push('/receipts')} />
      </Card>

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
    backgroundColor: colors.brand100,
  },
  avatarText: { fontSize: 22, fontWeight: '700', color: colors.brand700 },
  name: { fontSize: 18, fontWeight: '700', color: colors.slate900 },
  muted: { fontSize: 14, color: colors.slate500 },
  menu: { paddingVertical: 4, gap: 0 },
  server: { fontSize: 12, color: colors.slate400, textAlign: 'center' },
});