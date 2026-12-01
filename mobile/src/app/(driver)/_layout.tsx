import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HeaderBell } from '@/components/HeaderBell';
import { colors } from '@/theme';
import type { IconName } from '@/utils/labels';

function icon(name: IconName) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} size={size} color={color as string} />;
  };
}

function headerRight() {
  return <HeaderBell />;
}

// The driver's 4 tabs (a household sees the (tabs) group instead)
export default function DriverTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.brand600,
        tabBarInactiveTintColor: colors.slate400,
        headerTitleStyle: { color: colors.slate900 },
        headerRight,
      }}
    >
      <Tabs.Screen name="route" options={{ title: 'My route', tabBarIcon: icon('navigate') }} />
      <Tabs.Screen name="stops" options={{ title: 'Pickups', tabBarIcon: icon('cube') }} />
      <Tabs.Screen name="issues" options={{ title: 'Reports', tabBarIcon: icon('warning') }} />
      <Tabs.Screen name="profile" options={{ title: 'Account', tabBarIcon: icon('person-circle') }} />
    </Tabs>
  );
}