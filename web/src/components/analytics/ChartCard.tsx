import { LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';

interface Props {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

// White card with a title, for one chart or table
export function ChartCard({ title, description, action, className = '', children }: Readonly<Props>) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-slate-900">{title}</h3>
          {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

// Shown inside a chart card when the period has no data
export function NoChartData({ message = 'No data for this period' }: Readonly<{ message?: string }>) {
  return (
    <div className="flex h-56 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-400">
      {message}
    </div>
  );
}

// Shown while a tab loads its data
export function TabLoader() {
  return (
    <div className="flex h-64 items-center justify-center text-brand-600">
      <LoaderCircle className="size-8 animate-spin" />
    </div>
  );
}