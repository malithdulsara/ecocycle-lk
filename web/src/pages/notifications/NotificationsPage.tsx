import { useState } from 'react';
import { BellOff, CheckCheck } from 'lucide-react';
import { useAuth } from '../../auth/useAuth';
import { NotificationItem } from '../../components/notifications/NotificationItem';
import { PageLoader } from '../../components/Spinner';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { useNotifications } from '../../notifications/useNotifications';
import { NotificationSettings } from './NotificationSettings';
import { ReminderRunCard } from './ReminderRunCard';

type Filter = 'all' | 'unread';

// Every user: all notifications, plus email/SMS settings
export function NotificationsPage() {
  const { user } = useAuth();
  const { items, unreadCount, loading, live, markAllRead, open } = useNotifications();
  const [filter, setFilter] = useState<Filter>('all');

  if (loading) {
    return <PageLoader />;
  }

  const shown = filter === 'unread' ? items.filter((item) => !item.read) : items;
  const emptyText = filter === 'unread' ? 'You have read everything.' : 'No notifications yet.';

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Notifications"
        description="Updates about collections, your requests and complaints."
        actions={
          unreadCount > 0 && (
            <Button variant="secondary" onClick={() => void markAllRead()}>
              <CheckCheck className="size-4" /> Mark all as read
            </Button>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              {(['all', 'unread'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    filter === value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {value === 'all' ? 'All' : `Unread (${unreadCount})`}
                </button>
              ))}
            </div>
            <span className="flex items-center gap-1.5 text-xs text-slate-500" data-testid="live-status">
              <span className={`size-2 rounded-full ${live ? 'bg-brand-500' : 'bg-slate-300'}`} />
              {live ? 'Live' : 'Connecting...'}
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {shown.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-14 text-center text-sm text-slate-500">
                <BellOff className="mb-2 size-7 text-slate-300" />
                {emptyText}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {shown.map((notification) => (
                  <NotificationItem key={notification.id} notification={notification} onOpen={open} />
                ))}
              </div>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-400">Showing your latest 50.</p>
        </div>

        <div className="space-y-6">
          <NotificationSettings />
          {user?.role === 'ADMIN' && <ReminderRunCard />}
        </div>
      </div>
    </div>
  );
}