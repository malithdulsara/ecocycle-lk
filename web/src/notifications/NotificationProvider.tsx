import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { getErrorMessage } from '../api/client';
import { notificationApi } from '../api/notificationApi';
import { useLiveTopic } from '../hooks/useLiveTopic';
import type { AppNotification } from '../types/notification';
import { NOTIFICATIONS_QUEUE } from '../utils/notification';
import { NotificationContext, type NotificationContextValue } from './NotificationContext';

// Keeps the logged-in user's notifications and listens for new ones
export function NotificationProvider({ children }: Readonly<{ children: ReactNode }>) {
  const navigate = useNavigate();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const openLink = useCallback(
    (link: string | null) => {
      if (link) {
        void navigate(link);
      }
    },
    [navigate],
  );

  // A new notification arrived from the server
  const handleLive = useCallback(
    (notification: AppNotification) => {
      setItems((current) => [notification, ...current.filter((item) => item.id !== notification.id)]);
      setUnreadCount((count) => count + 1);
      toast(notification.title, {
        description: notification.message,
        action: notification.link ? { label: 'Open', onClick: () => openLink(notification.link) } : undefined,
      });
    },
    [openLink],
  );

  const live = useLiveTopic<AppNotification>(NOTIFICATIONS_QUEUE, handleLive);

  // Load on start, and again after each (re)connect so nothing sent while offline is missed
  useEffect(() => {
    let active = true;
    Promise.all([notificationApi.getMine(), notificationApi.countUnread()])
      .then(([list, count]) => {
        if (active) {
          setItems(list);
          setUnreadCount(count);
        }
      })
      .catch((error: unknown) => console.warn('Could not load notifications', getErrorMessage(error)))
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [live]);

  const markRead = useCallback(async (id: number) => {
    // Update the screen first, then tell the server
    setItems((current) => current.map((item) => (item.id === id ? { ...item, read: true } : item)));
    try {
      await notificationApi.markRead(id);
      setUnreadCount(await notificationApi.countUnread());
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      await notificationApi.markAllRead();
      setItems((current) => current.map((item) => ({ ...item, read: true })));
      setUnreadCount(0);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }, []);

  const open = useCallback(
    (notification: AppNotification) => {
      if (!notification.read) {
        void markRead(notification.id);
      }
      openLink(notification.link);
    },
    [markRead, openLink],
  );

  const value = useMemo<NotificationContextValue>(
    () => ({ items, unreadCount, loading, live, markRead, markAllRead, open }),
    [items, unreadCount, loading, live, markRead, markAllRead, open],
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}