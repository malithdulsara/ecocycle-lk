import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, BellOff, CheckCheck } from 'lucide-react';
import { useNotifications } from '../../notifications/useNotifications';
import type { AppNotification } from '../../types/notification';
import { BELL_LIMIT, badgeCount } from '../../utils/notification';
import { NotificationItem } from './NotificationItem';

// Bell in the header: red count of unread, and a drop-down with the latest ones
export function NotificationBell() {
  const { items, unreadCount, markAllRead, open: openNotification } = useNotifications();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside or pressing Escape
  useEffect(() => {
    if (!open) {
      return;
    }
    function handleClick(event: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  function handleOpen(notification: AppNotification) {
    setOpen(false);
    openNotification(notification);
  }

  function seeAll() {
    setOpen(false);
    void navigate('/notifications');
  }

  const latest = items.slice(0, BELL_LIMIT);

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative rounded-xl p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-expanded={open}
        data-testid="notification-bell"
      >
        <Bell className="size-5" />
        {unreadCount > 0 && (
          <span
            className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white ring-2 ring-white"
            data-testid="notification-badge"
          >
            {badgeCount(unreadCount)}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="font-semibold text-slate-900">Notifications</p>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="flex items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-800"
              >
                <CheckCheck className="size-4" /> Mark all as read
              </button>
            )}
          </div>

          {latest.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-10 text-center text-sm text-slate-500">
              <BellOff className="mb-2 size-6 text-slate-300" />
              Nothing yet. Updates about your requests and collections will show here.
            </div>
          ) : (
            <div className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto">
              {latest.map((notification) => (
                <NotificationItem key={notification.id} notification={notification} onOpen={handleOpen} compact />
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={seeAll}
            className="block w-full border-t border-slate-100 px-4 py-3 text-center text-sm font-medium text-brand-700 hover:bg-slate-50"
          >
            See all notifications
          </button>
        </div>
      )}
    </div>
  );
}