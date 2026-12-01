import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import type { User } from '@/types/api';
import { appScreenFor } from '@/utils/labels';
import { canUsePush, loadNotifications, registerForPush } from './push';

type Href = Parameters<ReturnType<typeof useRouter>['push']>[0];

// After login: register this phone for push, and open the right screen when a notification is tapped
export function usePushNotifications(user: User | null) {
  const router = useRouter();
  const userId = user?.id ?? null;

  useEffect(() => {
    if (userId === null || !canUsePush()) {
      return;
    }
    let active = true;
    let removeListener: (() => void) | undefined;

    function open(link: unknown) {
      const screen = appScreenFor(typeof link === 'string' ? link : null);
      if (screen) {
        router.push(screen as Href);
      }
    }

    registerForPush().catch((error: unknown) => console.warn('Push registration failed', error));

    void loadNotifications().then(async (Notifications) => {
      if (!active) {
        return;
      }
      // Show the notification even when the app is open
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
      const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
        open(response.notification.request.content.data?.link);
      });
      removeListener = () => subscription.remove();

      // The app was closed and opened by tapping a notification
      const last = await Notifications.getLastNotificationResponseAsync();
      if (active && last) {
        open(last.notification.request.content.data?.link);
      }
    });

    return () => {
      active = false;
      removeListener?.();
    };
  }, [userId, router]);
}