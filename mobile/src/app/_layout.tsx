import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '@/auth/AuthProvider';
import { useAuth } from '@/auth/useAuth';
import { Loading } from '@/components/States';
import { usePushNotifications } from '@/notifications/usePushNotifications';
import { colors } from '@/theme';

// Root of the app: login first, then the tabs and the other screens
export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <RootNavigator />
    </AuthProvider>
  );
}

function RootNavigator() {
  const { user, loading } = useAuth();
  usePushNotifications(user);

  // Checking the saved login
  if (loading) {
    return <Loading />;
  }

  const loggedIn = user !== null;
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.brand700,
        // Only the arrow on the back button (not the name of the previous screen, e.g. "(tabs)")
        headerBackButtonDisplayMode: 'minimal',
        headerTitleStyle: { color: colors.slate900 },
        contentStyle: { backgroundColor: colors.slate50 },
      }}
    >
      {/* Only when logged in. Otherwise Expo Router sends the user to the login screen. */}
      <Stack.Protected guard={loggedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="new-pickup" options={{ title: 'New pickup request', presentation: 'modal' }} />
        <Stack.Screen name="complaints" options={{ title: 'My complaints' }} />
        <Stack.Screen name="new-complaint" options={{ title: 'Report a problem', presentation: 'modal' }} />
        <Stack.Screen name="truck-map" options={{ title: 'Truck near you' }} />
        <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
        <Stack.Screen name="notification-settings" options={{ title: 'Notification settings' }} />
        <Stack.Screen name="rewards" options={{ title: 'Rewards' }} />
        <Stack.Screen name="receipts" options={{ title: 'Receipts' }} />
      </Stack.Protected>

      <Stack.Protected guard={!loggedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}