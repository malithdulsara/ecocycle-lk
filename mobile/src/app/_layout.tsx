import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '@/auth/AuthProvider';
import { useAuth } from '@/auth/useAuth';
import { Loading } from '@/components/States';
import { usePushNotifications } from '@/notifications/usePushNotifications';
import { colors } from '@/theme';
// Defines the background location task. Must be imported when the app starts.
import '@/tracking/routeTracking';

// Root of the app: login first, then the household tabs or the driver tabs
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
  const household = user?.role === 'HOUSEHOLD';
  const driver = user?.role === 'DRIVER';
  return (
    <Stack
      screenOptions={{
        // A solid white top bar. On iOS 26 it is see-through by default and covers the top of the screen.
        headerTransparent: false,
        headerStyle: { backgroundColor: colors.white },
        headerTintColor: colors.brand700,
        // Only the arrow on the back button (not the name of the previous screen, e.g. "(tabs)")
        headerBackButtonDisplayMode: 'minimal',
        headerTitleStyle: { color: colors.slate900 },
        contentStyle: { backgroundColor: colors.slate50 },
      }}
    >
      {/* Only when logged in. Otherwise Expo Router sends the user to the login screen. */}
      <Stack.Protected guard={household}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="new-pickup" options={{ title: 'New pickup request', presentation: 'modal' }} />
        <Stack.Screen name="complaints" options={{ title: 'My complaints' }} />
        <Stack.Screen name="new-complaint" options={{ title: 'Report a problem', presentation: 'modal' }} />
        <Stack.Screen name="truck-map" options={{ title: 'Truck near you' }} />
        <Stack.Screen name="rewards" options={{ title: 'Rewards' }} />
        <Stack.Screen name="receipts" options={{ title: 'Receipts' }} />
        <Stack.Screen name="classify" options={{ title: 'What bin does it go in?' }} />
      </Stack.Protected>

      <Stack.Protected guard={driver}>
        <Stack.Screen name="(driver)" options={{ headerShown: false }} />
        <Stack.Screen name="report-issue" options={{ title: 'Report a problem', presentation: 'modal' }} />
      </Stack.Protected>

      {/* Both households and drivers */}
      <Stack.Protected guard={loggedIn}>
        <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
        <Stack.Screen name="notification-settings" options={{ title: 'Notification settings' }} />
      </Stack.Protected>

      <Stack.Protected guard={!loggedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}