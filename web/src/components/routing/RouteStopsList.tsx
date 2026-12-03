import { useCallback, useState } from 'react';
import { CircleCheck, Navigation, Package } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../api/client';
import { routingApi } from '../../api/routingApi';
import { useApiData } from '../../hooks/useApiData';
import type { RouteStop } from '../../types/routing';
import { directionsUrl } from '../../utils/routing';
import { Button } from '../ui/Button';

interface Props {
  routeId: number;
  inProgress: boolean; // stops can only be marked done while the route is in progress
}

const NO_STOPS: RouteStop[] = [];

// Driver: the stops of a route in the optimized order (SRS FR-RO-07)
export function RouteStopsList({ routeId, inProgress }: Readonly<Props>) {
  const loadStops = useCallback(() => routingApi.getRouteStops(routeId), [routeId]);
  const { data: stops, setData: setStops } = useApiData(loadStops, NO_STOPS);
  const [busyId, setBusyId] = useState<number | null>(null);

  if (stops.length === 0) {
    return null; // the route was planned without stops
  }

  const next = stops.find((s) => !s.completedAt) ?? null;
  const done = stops.filter((s) => s.completedAt).length;

  async function markDone(stop: RouteStop) {
    setBusyId(stop.id);
    try {
      const saved = await routingApi.completeStop(routeId, stop.id);
      setStops((list) => list.map((s) => (s.id === saved.id ? saved : s)));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mt-4 border-t border-slate-100 pt-4">
      <div className="mb-2 flex items-center justify-between text-sm">
        <p className="font-semibold text-slate-900">Stops in order</p>
        <p className="text-slate-500">
          {done} of {stops.length} done
        </p>
      </div>
      <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full bg-brand-500" style={{ width: `${Math.round((done / stops.length) * 100)}%` }} />
      </div>
      <ol className="space-y-1.5">
        {stops.map((stop, index) => {
          const isNext = inProgress && next?.id === stop.id;
          return (
            <li
              key={stop.id}
              className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm ${
                isNext ? 'border border-brand-300 bg-brand-50' : 'bg-slate-50'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span className="w-5 shrink-0 text-right font-semibold text-slate-400">{index + 1}</span>
                <span className={`truncate ${stop.completedAt ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                  {stop.stopType === 'PICKUP' && <Package className="mr-1 inline size-3.5 text-amber-600" />}
                  {stop.name}
                </span>
              </span>
              {stop.completedAt ? (
                <CircleCheck className="size-5 shrink-0 text-brand-600" />
              ) : (
                <span className="flex shrink-0 items-center gap-1">
                  <a
                    href={directionsUrl(stop.latitude, stop.longitude)}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg p-2 text-sky-600 hover:bg-sky-50"
                    aria-label={`Directions to ${stop.name}`}
                  >
                    <Navigation className="size-4" />
                  </a>
                  {inProgress && (
                    <Button variant="secondary" className="px-3 py-1.5 text-xs" loading={busyId === stop.id} onClick={() => markDone(stop)}>
                      Done
                    </Button>
                  )}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}