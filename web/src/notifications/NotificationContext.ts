import { createContext } from 'react';
import type { AppNotification } from '../types/notification';

export interface NotificationContextValue {
  items: AppNotification[]; // latest 50, newest first
  unreadCount: number;
  loading: boolean;
  live: boolean; // true while connected, so new ones arrive straight away
  markRead: (id: number) => Promise<void>;
  markAllRead: () => Promise<void>;
  open: (notification: AppNotification) => void; // mark as read and go to its page
}

export const NotificationContext = createContext<NotificationContextValue | null>(null);