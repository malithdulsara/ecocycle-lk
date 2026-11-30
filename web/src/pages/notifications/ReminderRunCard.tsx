import { useState } from 'react';
import { BellRing } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../api/client';
import { notificationApi } from '../../api/notificationApi';
import { Button } from '../../components/ui/Button';

// Admin: reminders go out by themselves at 6 PM. This sends them now (e.g. for a test).
export function ReminderRunCard() {
  const [sending, setSending] = useState(false);

  async function send() {
    setSending(true);
    try {
      const result = await notificationApi.runReminders();
      toast.success(`Reminders for ${result.collectionDate} sent to ${result.households} households`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="flex items-center gap-2 font-semibold text-slate-900">
        <BellRing className="size-5 text-brand-600" /> Collection reminders
      </h3>
      <p className="mt-1 text-sm text-slate-500">
        Households are reminded every evening at 6 PM about the next day's collection. You can send them now.
      </p>
      <Button variant="secondary" className="mt-4 w-full" loading={sending} onClick={() => void send()}>
        Send tomorrow's reminders now
      </Button>
    </div>
  );
}