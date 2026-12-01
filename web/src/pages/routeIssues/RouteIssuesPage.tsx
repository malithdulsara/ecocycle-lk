import { useCallback, useState, type SubmitEvent } from 'react';
import { CheckCircle2, Clock, Inbox, MapPin, Package, Phone, Truck, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../api/client';
import { routeIssueApi } from '../../api/routeIssueApi';
import { EmptyState } from '../../components/EmptyState';
import { LocationMap } from '../../components/map/LocationMap';
import { PhotoThumb } from '../../components/pickup/PhotoThumb';
import { PageLoader } from '../../components/Spinner';
import { Button } from '../../components/ui/Button';
import { TextAreaInput } from '../../components/ui/form';
import { PageHeader } from '../../components/ui/PageHeader';
import { useApiData } from '../../hooks/useApiData';
import type { RouteIssue, RouteIssueStatus, RouteIssueType } from '../../types/routeIssue';
import { formatDateTime } from '../../utils/complaint';

const TYPE_LABELS: Record<RouteIssueType, string> = {
  TRUCK_BREAKDOWN: 'Truck breakdown',
  ROAD_BLOCKED: 'Road blocked',
  NO_ACCESS: 'Cannot reach the place',
  BIN_OVERFLOWING: 'Too much waste',
  WRONG_WASTE: 'Wrong or mixed waste',
  ILLEGAL_DUMPING: 'Illegal dumping',
  OTHER: 'Other',
};

type Filter = RouteIssueStatus | 'ALL';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'OPEN', label: 'Open' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'ALL', label: 'All' },
];

// Council officer / admin: problems drivers reported from the mobile app
export function RouteIssuesPage() {
  const [filter, setFilter] = useState<Filter>('OPEN');
  const load = useCallback(() => routeIssueApi.getAll(filter === 'ALL' ? undefined : filter), [filter]);
  const { data: issues, setData: setIssues, loading } = useApiData(load, []);

  function replace(updated: RouteIssue) {
    setIssues((list) =>
      filter === 'OPEN' ? list.filter((i) => i.id !== updated.id) : list.map((i) => (i.id === updated.id ? updated : i)),
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Driver reports"
        description="Breakdowns, blocked roads and other problems drivers report from the road."
      />

      <div className="mb-4 flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
              filter === f.value
                ? 'bg-brand-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading && <PageLoader />}
      {!loading && issues.length === 0 && (
        <EmptyState icon={Inbox} title="Nothing here" message="No driver reports in this list." />
      )}
      {!loading && (
        <div className="space-y-3">
          {issues.map((issue) => (
            <IssueCard key={issue.id} issue={issue} onResolved={replace} />
          ))}
        </div>
      )}
    </div>
  );
}

function IssueCard({ issue, onResolved }: Readonly<{ issue: RouteIssue; onResolved: (issue: RouteIssue) => void }>) {
  const [showMap, setShowMap] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const open = issue.status === 'OPEN';
  const hasLocation = issue.latitude !== null && issue.longitude !== null;

  async function resolve(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      const updated = await routeIssueApi.resolve(issue.id, note);
      toast.success('Marked as resolved. The driver was told.');
      onResolved(updated);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-slate-900">{TYPE_LABELS[issue.type]}</h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                open ? 'bg-amber-50 text-amber-700' : 'bg-brand-50 text-brand-700'
              }`}
            >
              {open ? 'Open' : 'Resolved'}
            </span>
          </div>
          <p className="text-sm text-slate-700">{issue.description}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
            <span className="flex items-center gap-1.5">
              <UserRound className="size-4" /> {issue.driverName}
            </span>
            {issue.driverPhone && (
              <a href={`tel:${issue.driverPhone}`} className="flex items-center gap-1.5 text-brand-700 hover:underline">
                <Phone className="size-4" /> {issue.driverPhone}
              </a>
            )}
            {issue.registrationNumber && (
              <span className="flex items-center gap-1.5 font-mono">
                <Truck className="size-4" /> {issue.registrationNumber}
              </span>
            )}
            {issue.wardName && (
              <span className="flex items-center gap-1.5">
                <MapPin className="size-4" /> {issue.wardName}
              </span>
            )}
            {issue.pickupAddress && (
              <span className="flex items-center gap-1.5">
                <Package className="size-4" /> Pickup #{issue.pickupId}: {issue.pickupAddress}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Clock className="size-4" /> {formatDateTime(issue.createdAt)}
            </span>
          </div>
        </div>
        {issue.photoFileName && <PhotoThumb fileName={issue.photoFileName} className="size-20" />}
      </div>

      {issue.resolutionNote && (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-800">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <span>
            {issue.resolutionNote}
            <span className="block text-xs text-brand-700/80">
              {issue.resolvedByName} · {issue.resolvedAt ? formatDateTime(issue.resolvedAt) : ''}
            </span>
          </span>
        </p>
      )}

      {showMap && hasLocation && (
        <LocationMap value={{ latitude: issue.latitude ?? 0, longitude: issue.longitude ?? 0 }} className="mt-3 h-56" />
      )}

      {resolving && (
        <form onSubmit={resolve} className="mt-3 space-y-3 rounded-xl border border-brand-200 bg-brand-50/50 p-4">
          <TextAreaInput
            id={`issue-note-${issue.id}`}
            label="What was done? (the driver will see this)"
            placeholder="A spare truck is on the way"
            rows={2}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setResolving(false)}>
              Back
            </Button>
            <Button type="submit" loading={busy}>
              Mark as resolved
            </Button>
          </div>
        </form>
      )}

      {!resolving && (hasLocation || open) && (
        <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
          {hasLocation && (
            <Button variant="secondary" onClick={() => setShowMap((v) => !v)}>
              <MapPin className="size-4" /> {showMap ? 'Hide map' : 'Show on map'}
            </Button>
          )}
          {open && (
            <Button onClick={() => setResolving(true)}>
              <CheckCircle2 className="size-4" /> Resolve
            </Button>
          )}
        </div>
      )}
    </div>
  );
}