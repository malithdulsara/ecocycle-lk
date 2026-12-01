import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import { notificationApi } from '@/api/notificationApi';

// Push notifications only work in a development or release build of the app, on a real phone.
// Expo Go (from the Play Store) cannot receive them, so there we skip push
// and the user still sees everything on the Notifications screen.
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export function canUsePush(): boolean {
  return Platform.OS !== 'web' && Device.isDevice && !isExpoGo;
}

// expo-notifications is loaded only when push can work, so Expo Go does not show warnings about it
export async function loadNotifications() {
  return import('expo-notifications');
}

// The push token of this phone, once it was sent to the backend
let registeredToken: string | null = null;

// Asks for permission, gets this phone's Expo push token and sends it to the backend.
// Returns false when push cannot be used (Expo Go, emulator, no permission, no EAS project id).
export async function registerForPush(): Promise<boolean> {
  if (!canUsePush()) {
    return false;
  }
  const Notifications = await loadNotifications();

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'EcoCycle LK',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#059669',
    });
  }

  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    status = (await Notifications.requestPermissionsAsync()).status;
  }
  if (status !== 'granted') {
    return false;
  }

  // Set by "eas init" / "eas build" in app.json (expo.extra.eas.projectId)
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    console.warn('Push notifications need an EAS project id. Run "npx eas-cli@latest init" in the mobile folder.');
    return false;
  }

  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  await notificationApi.registerDevice({ token, platform: Platform.OS === 'ios' ? 'ios' : 'android' });
  registeredToken = token;
  return true;
}

// On logout: this phone should stop getting the user's notifications
export async function unregisterPush(): Promise<void> {
  if (registeredToken) {
    const token = registeredToken;
    registeredToken = null;
    await notificationApi.removeDevice(token);
  }
}