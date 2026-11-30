import {
  CalendarDays,
  CalendarX2,
  ClipboardList,
  Coins,
  MessageSquareWarning,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import type { NotificationType } from '../types/notification';

// The browser listens here. The backend sends each user only their own notifications.
export const NOTIFICATIONS_QUEUE = '/user/queue/notifications';

// How many notifications the bell shows
export const BELL_LIMIT = 6;

export const NOTIFICATION_STYLES: Record<NotificationType, { icon: LucideIcon; className: string }> = {
  COLLECTION_REMINDER: { icon: CalendarDays, className: 'bg-brand-50 text-brand-600' },
  SCHEDULE_CHANGE: { icon: CalendarX2, className: 'bg-amber-50 text-amber-600' },
  PICKUP_UPDATE: { icon: Truck, className: 'bg-sky-50 text-sky-600' },
  COMPLAINT_UPDATE: { icon: MessageSquareWarning, className: 'bg-rose-50 text-rose-600' },
  POINTS: { icon: Coins, className: 'bg-violet-50 text-violet-600' },
  NEW_TASK: { icon: ClipboardList, className: 'bg-slate-100 text-slate-600' },
};

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// "just now", "5 min ago", "3 h ago", "yesterday", "28 Nov"
export function timeAgo(iso: string, now: number = Date.now()): string {
  const diff = now - new Date(iso).getTime();
  if (diff < MINUTE) {
    return 'just now';
  }
  if (diff < HOUR) {
    return `${Math.floor(diff / MINUTE)} min ago`;
  }
  if (diff < DAY) {
    return `${Math.floor(diff / HOUR)} h ago`;
  }
  if (diff < 2 * DAY) {
    return 'yesterday';
  }
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

// 3 -> "3", 120 -> "99+"
export function badgeCount(count: number): string {
  return count > 99 ? '99+' : String(count);
}