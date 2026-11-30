import { useState } from 'react';
import { Mail, MessageSquare, CalendarDays, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../api/client';
import { notificationApi } from '../../api/notificationApi';
import { useAuth } from '../../auth/useAuth';
import { Spinner } from '../../components/Spinner';
import { useApiData } from '../../hooks/useApiData';
import type { NotificationPreferences, PreferencesRequest } from '../../types/notification';

const DEFAULTS: NotificationPreferences = {
  emailEnabled: true,
  smsEnabled: true,
  collectionReminders: true,
  email: '',
  phone: null,
};

type Setting = keyof PreferencesRequest;

interface Row {
  key: Setting;
  icon: LucideIcon;
  label: string;
  description: (prefs: NotificationPreferences) => string;
}

const ROWS: Row[] = [
  {
    key: 'emailEnabled',
    icon: Mail,
    label: 'Email',
    description: (prefs) => `Send a copy of each notification to ${prefs.email || 'your email'}`,
  },
  {
    key: 'smsEnabled',
    icon: MessageSquare,
    label: 'SMS',
    description: (prefs) =>
      prefs.phone
        ? `Text ${prefs.phone} about collections, pickups and complaints`
        : 'Add a phone number to your account to get SMS',
  },
  {
    key: 'collectionReminders',
    icon: CalendarDays,
    label: 'Collection reminders',
    description: () => 'The evening before your waste is collected',
  },
];

// Email / SMS / reminder switches. Each change is saved straight away.
export function NotificationSettings() {
  const { user } = useAuth();
  const { data: prefs, setData: setPrefs, loading } = useApiData(notificationApi.getPreferences, DEFAULTS);
  const [saving, setSaving] = useState<Setting | null>(null);

  // Only households have collections
  const rows = ROWS.filter((row) => row.key !== 'collectionReminders' || user?.role === 'HOUSEHOLD');

  async function toggle(key: Setting) {
    const request: PreferencesRequest = {
      emailEnabled: prefs.emailEnabled,
      smsEnabled: prefs.smsEnabled,
      collectionReminders: prefs.collectionReminders,
      [key]: !prefs[key],
    };
    setSaving(key);
    try {
      setPrefs(await notificationApi.updatePreferences(request));
      toast.success('Settings saved');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="font-semibold text-slate-900">How we reach you</h3>
      <p className="mt-1 text-sm text-slate-500">You always see notifications here in the app.</p>

      {loading ? (
        <div className="flex justify-center py-6 text-brand-600">
          <Spinner />
        </div>
      ) : (
        <div className="mt-4 divide-y divide-slate-100">
          {rows.map((row) => {
            const noPhone = row.key === 'smsEnabled' && !prefs.phone;
            const on = prefs[row.key] && !noPhone; // no phone = no SMS, so show it as off
            const disabled = saving !== null || noPhone;
            return (
              <div key={row.key} className="flex items-center gap-3 py-3">
                <row.icon className="size-5 shrink-0 text-slate-400" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900">{row.label}</p>
                  <p className="text-xs text-slate-500">{row.description(prefs)}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={row.label}
                  disabled={disabled}
                  onClick={() => void toggle(row.key)}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    on ? 'bg-brand-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform ${
                      on ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}