import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ChartColumn, FileSpreadsheet, FileText, MessageSquareWarning, Recycle, Truck, type LucideIcon } from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi';
import { getErrorMessage } from '../../api/client';
import { useAuth } from '../../auth/useAuth';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import type { AnalyticsFilters, ExportFormat } from '../../types/analytics';
import { defaultFilters } from '../../utils/analytics';
import { AnalyticsFiltersBar } from './AnalyticsFiltersBar';
import { ComplaintsTab } from './ComplaintsTab';
import { FleetTab } from './FleetTab';
import { OverviewTab } from './OverviewTab';
import { RecyclingTab } from './RecyclingTab';

type Tab = 'overview' | 'complaints' | 'recycling' | 'fleet';

const TABS: { value: Tab; label: string; icon: LucideIcon; staffOnly: boolean }[] = [
  { value: 'overview', label: 'Collections', icon: ChartColumn, staffOnly: true },
  { value: 'complaints', label: 'Complaints', icon: MessageSquareWarning, staffOnly: true },
  { value: 'recycling', label: 'Recycling', icon: Recycle, staffOnly: false },
  { value: 'fleet', label: 'Fleet', icon: Truck, staffOnly: true },
];

const FILTER_KEYS: (keyof AnalyticsFilters)[] = ['from', 'to', 'councilId', 'wardId', 'wasteTypeId', 'truckId'];

// Council officer / admin / recycling company manager: municipal analytics (SRS FR-AN-01 to FR-AN-07).
// The filters live in the URL, so a filtered view can be bookmarked or shared.
export function AnalyticsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [exporting, setExporting] = useState<ExportFormat | null>(null);

  // A recycling company manager only sees the reward programme
  const isStaff = user?.role === 'ADMIN' || user?.role === 'COUNCIL_OFFICER';
  const tabs = TABS.filter((t) => isStaff || !t.staffOnly);

  const defaults = defaultFilters();
  const filters: AnalyticsFilters = {
    from: searchParams.get('from') ?? defaults.from,
    to: searchParams.get('to') ?? defaults.to,
    councilId: searchParams.get('councilId') ?? '',
    wardId: searchParams.get('wardId') ?? '',
    wasteTypeId: searchParams.get('wasteTypeId') ?? '',
    truckId: isStaff ? (searchParams.get('truckId') ?? '') : '',
  };
  const requestedTab = searchParams.get('tab') as Tab | null;
  const tab: Tab = tabs.some((t) => t.value === requestedTab) ? requestedTab! : tabs[0].value;

  function update(changes: Partial<AnalyticsFilters> & { tab?: Tab }) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
    }
    setSearchParams(next, { replace: true });
  }

  // Drill down from a chart: show only this ward / truck (SRS FR-AN-06)
  function drillToWard(councilId: number, wardId: number) {
    update({ councilId: String(councilId), wardId: String(wardId) });
    toast.info('Showing one ward. Press Reset to see everything again.');
  }

  function drillToTruck(truckId: number) {
    update({ truckId: String(truckId) });
  }

  async function download(format: ExportFormat) {
    setExporting(format);
    try {
      await analyticsApi.download(filters, format);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setExporting(null);
    }
  }

  // A stable key: tabs reload their data when any filter changes
  const filterKey = FILTER_KEYS.map((k) => filters[k]).join('|');

  return (
    <div>
      <PageHeader
        title="Analytics"
        description={
          isStaff
            ? 'Collections, waste collected, complaints, recycling and fleet for any period and area.'
            : 'Recycling and reward programme results for any period and area.'
        }
        actions={
          <>
            <Button variant="secondary" loading={exporting === 'csv'} onClick={() => download('csv')}>
              <FileSpreadsheet className="size-4" /> CSV
            </Button>
            <Button variant="secondary" loading={exporting === 'pdf'} onClick={() => download('pdf')}>
              <FileText className="size-4" /> PDF
            </Button>
          </>
        }
      />

      <AnalyticsFiltersBar filters={filters} onChange={update} showTruck={isStaff} />

      {tabs.length > 1 && (
        <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
          {tabs.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => update({ tab: value })}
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
      )}

      {tab === 'overview' && <OverviewTab key={filterKey} filters={filters} onWardClick={drillToWard} />}
      {tab === 'complaints' && <ComplaintsTab key={filterKey} filters={filters} />}
      {tab === 'recycling' && <RecyclingTab key={filterKey} filters={filters} />}
      {tab === 'fleet' && <FleetTab key={filterKey} filters={filters} onTruckClick={drillToTruck} />}
    </div>
  );
}