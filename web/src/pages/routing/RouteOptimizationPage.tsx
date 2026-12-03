import { useState } from 'react';
import { MapPin, Route, type LucideIcon } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { PlansTab } from './PlansTab';
import { PointsSetupTab } from './PointsSetupTab';

type Tab = 'plans' | 'setup';

const TABS: { value: Tab; label: string; icon: LucideIcon }[] = [
  { value: 'plans', label: 'Route plans', icon: Route },
  { value: 'setup', label: 'Collection points & depots', icon: MapPin },
];

// Officer / admin: optimized daily collection routes (SRS section "Route optimization")
export function RouteOptimizationPage() {
  const [tab, setTab] = useState<Tab>('plans');

  return (
    <div>
      <PageHeader
        title="Route optimization"
        description="Shortest collection routes for each truck, within its capacity and shift."
      />

      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {TABS.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            onClick={() => setTab(value)}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${
              tab === value
                ? 'bg-brand-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'plans' && <PlansTab />}
      {tab === 'setup' && <PointsSetupTab />}
    </div>
  );
}