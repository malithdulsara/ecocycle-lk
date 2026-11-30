import type { AppNotification } from '../../types/notification';
import { NOTIFICATION_STYLES, timeAgo } from '../../utils/notification';

interface Props {
  notification: AppNotification;
  onOpen: (notification: AppNotification) => void;
  compact?: boolean; // smaller text in the bell list
}

// One notification row. Unread ones have a green dot and a light background.
export function NotificationItem({ notification, onOpen, compact = false }: Readonly<Props>) {
  const style = NOTIFICATION_STYLES[notification.type];
  const Icon = style.icon;
  const background = notification.read ? 'bg-white hover:bg-slate-50' : 'bg-brand-50/50 hover:bg-brand-50';

  return (
    <button
      type="button"
      onClick={() => onOpen(notification)}
      className={`flex w-full items-start gap-3 px-4 text-left transition-colors ${compact ? 'py-3' : 'py-4'} ${background}`}
      data-testid="notification-item"
    >
      <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${style.className}`}>
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className={`text-sm text-slate-900 ${notification.read ? 'font-medium' : 'font-semibold'}`}>
            {notification.title}
          </span>
          <span className="shrink-0 text-xs text-slate-400">{timeAgo(notification.createdAt)}</span>
        </span>
        <span className={`mt-0.5 block text-sm text-slate-600 ${compact ? 'line-clamp-2' : ''}`}>{notification.message}</span>
      </span>
      {!notification.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-500" aria-label="Unread" />}
    </button>
  );
}