import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { LatLngTuple } from 'leaflet';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CircleCheck,
  Clock,
  Gauge,
  MapPin,
  Package,
  RotateCcw,
  Save,
  Send,
  Trash2,
  TrendingDown,
  TriangleAlert,
  UserRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../api/client';
import { routingApi } from '../../api/routingApi';
import { RouteMap, type MapLine, type MapStop } from '../../components/routing/RouteMap';
import { PlanStatusBadge } from '../../components/routing/PlanStatusBadge';
import { PageLoader } from '../../components/Spinner';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useApiData } from '../../hooks/useApiData';
import type { PlanTruck, RoutePlan, RouteStop } from '../../types/routing';
import { formatMinutes, savingPercent, truckColor } from '../../utils/routing';

// planTruckId -> stop ids in driving order
type Layout = Record<number, number[]>;

const UNASSIGNED = 'none';

function layoutOf(plan: RoutePlan): Layout {
  const layout: Layout = {};
  plan.trucks.forEach((t) => {
    layout[t.id] = t.stops.map((s) => s.id);
  });
  return layout;
}

function sameLayout(a: Layout, b: Layout): boolean {
  return Object.keys(a).every((key) => {
    const x = a[Number(key)];
    const y = b[Number(key)] ?? [];
    return x.length === y.length && x.every((id, i) => id === y[i]);
  });
}

// Officer / admin: one plan on a map, manual changes (SRS FR-RO-06) and sending it to the drivers
export function PlanDetailPage() {
  const { planId } = useParams();
  const navigate = useNavigate();
  const loadPlan = useCallback(() => routingApi.getPlan(Number(planId)), [planId]);
  const { data: plan, setData: setPlan, loading } = useApiData<RoutePlan | null>(loadPlan, null);

  if (loading) {
    return <PageLoader />;
  }
  if (!plan) {
    return (
      <div className="space-y-4">
        <p className="text-slate-600">This plan was not found.</p>
        <Link to="/route-optimization" className="text-sm font-medium text-brand-700">
          Back to route plans
        </Link>
      </div>
    );
  }
  // key: start again from the server's layout whenever a new version of the plan arrives
  return (
    <PlanView
      key={`${plan.id}-${plan.status}-${plan.totalDistanceKm}-${plan.unassigned.length}`}
      plan={plan}
      onChanged={setPlan}
      onDeleted={() => navigate('/route-optimization')}
    />
  );
}

interface ViewProps {
  plan: RoutePlan;
  onChanged: (plan: RoutePlan) => void;
  onDeleted: () => void;
}

function PlanView({ plan, onChanged, onDeleted }: Readonly<ViewProps>) {
  const draft = plan.status === 'DRAFT';
  const [layout, setLayout] = useState<Layout>(() => layoutOf(plan));
  const [busy, setBusy] = useState<'save' | 'publish' | 'delete' | null>(null);
  const [confirm, setConfirm] = useState<'publish' | 'delete' | null>(null);

  const stopsById = useMemo(() => {
    const map = new Map<number, RouteStop>();
    [...plan.trucks.flatMap((t) => t.stops), ...plan.unassigned].forEach((s) => map.set(s.id, s));
    return map;
  }, [plan]);

  const placed = new Set(Object.values(layout).flat());
  const unassigned = [...stopsById.values()].filter((s) => !placed.has(s.id));
  const dirty = !sameLayout(layout, layoutOf(plan));
  const saving = savingPercent(plan);

  // ----- Manual changes (only in the browser until "Save changes") -----

  function moveInside(truckId: number, index: number, step: -1 | 1) {
    setLayout((current) => {
      const list = [...current[truckId]];
      const target = index + step;
      if (target < 0 || target >= list.length) {
        return current;
      }
      [list[index], list[target]] = [list[target], list[index]];
      return { ...current, [truckId]: list };
    });
  }

  // to = a plan truck id, or UNASSIGNED to leave the stop out
  function moveTo(stopId: number, to: string) {
    setLayout((current) => {
      const next: Layout = {};
      Object.entries(current).forEach(([key, ids]) => {
        next[Number(key)] = ids.filter((id) => id !== stopId);
      });
      if (to !== UNASSIGNED) {
        next[Number(to)] = [...next[Number(to)], stopId];
      }
      return next;
    });
  }

  async function run(action: 'save' | 'publish' | 'delete') {
    setBusy(action);
    try {
      if (action === 'save') {
        const saved = await routingApi.saveLayout(plan.id, {
          trucks: plan.trucks.map((t) => ({ planTruckId: t.id, stopIds: layout[t.id] })),
        });
        toast.success('Changes saved');
        onChanged(saved);
      } else if (action === 'publish') {
        const published = await routingApi.publish(plan.id);
        toast.success('Routes sent to the drivers');
        onChanged(published);
      } else {
        await routingApi.deletePlan(plan.id);
        toast.success('Plan deleted');
        onDeleted();
      }
      setConfirm(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  // ----- Map -----

  const depot = plan.depot;
  const end = plan.disposalSite ?? plan.depot;
  const lines: MapLine[] = [];
  const mapStops: MapStop[] = [];
  plan.trucks.forEach((truck, t) => {
    const color = truckColor(t);
    const ids = layout[truck.id];
    if (ids.length === 0) {
      return;
    }
    const positions: LatLngTuple[] = [[depot.latitude, depot.longitude]];
    ids.forEach((id, i) => {
      const stop = stopsById.get(id);
      if (!stop) {
        return;
      }
      positions.push([stop.latitude, stop.longitude]);
      mapStops.push({
        key: `stop-${id}`,
        latitude: stop.latitude,
        longitude: stop.longitude,
        number: i + 1,
        color,
        faded: stop.completedAt !== null,
        label: `${truck.registrationNumber} #${i + 1}: ${stop.name} (${stop.loadKg} kg)${stop.completedAt ? ' · done' : ''}`,
      });
    });
    positions.push([end.latitude, end.longitude]);
    lines.push({ key: `line-${truck.id}`, color, positions });
  });
  unassigned.forEach((stop) => {
    mapStops.push({
      key: `stop-${stop.id}`,
      latitude: stop.latitude,
      longitude: stop.longitude,
      color: '#94a3b8',
      label: `Not on a truck: ${stop.name}`,
    });
  });
  const sites = plan.disposalSite ? [plan.depot, plan.disposalSite] : [plan.depot];

  return (
    <div className="space-y-5">
      <Link to="/route-optimization" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> Route plans
      </Link>

      {/* Title + actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">{plan.wardName}</h2>
            <PlanStatusBadge status={plan.status} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {plan.planDate} · {plan.councilName} · {plan.wasteTypeName ?? 'All waste types'} · shift{' '}
            {formatMinutes(plan.shiftMinutes)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {draft && dirty && (
            <>
              <Button variant="ghost" onClick={() => setLayout(layoutOf(plan))}>
                <RotateCcw className="size-4" /> Undo
              </Button>
              <Button variant="secondary" loading={busy === 'save'} onClick={() => run('save')}>
                <Save className="size-4" /> Save changes
              </Button>
            </>
          )}
          <Button variant="dangerGhost" onClick={() => setConfirm('delete')}>
            <Trash2 className="size-4" /> Delete
          </Button>
          {draft && (
            <Button disabled={dirty} onClick={() => setConfirm('publish')} title={dirty ? 'Save your changes first' : undefined}>
              <Send className="size-4" /> Send to drivers
            </Button>
          )}
        </div>
      </div>

      {/* Numbers (SRS FR-RO-05) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Gauge} label="Total distance" value={`${plan.totalDistanceKm} km`} hint={`List order: ${plan.baselineDistanceKm} km`} />
        <Stat icon={Clock} label="Total time" value={formatMinutes(plan.totalMinutes)} hint={`List order: ${formatMinutes(plan.baselineMinutes)}`} />
        <Stat icon={MapPin} label="Stops" value={String(plan.stopCount - plan.unassigned.length)} hint={`${plan.unassigned.length} not on a truck`} />
        <Stat
          icon={TrendingDown}
          label="Saved"
          value={saving > 0 ? `${saving}%` : '-'}
          hint={saving > 0 ? `${(plan.baselineDistanceKm - plan.totalDistanceKm).toFixed(1)} km shorter` : 'Compared with list order'}
          highlight={saving > 0}
        />
      </div>
      {dirty && (
        <p className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
          <TriangleAlert className="size-4 shrink-0" /> You moved stops. Save the changes to update distance and time.
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_26rem]">
        <RouteMap sites={sites} stops={mapStops} lines={lines} className="h-[55vh] min-h-80 xl:h-[75vh]" />

        <div className="space-y-3 xl:max-h-[75vh] xl:overflow-y-auto xl:pr-1">
          {plan.trucks.map((truck, t) => (
            <TruckCard
              key={truck.id}
              truck={truck}
              color={truckColor(t)}
              stops={layout[truck.id].map((id) => stopsById.get(id)).filter((s): s is RouteStop => s !== undefined)}
              otherTrucks={plan.trucks.filter((o) => o.id !== truck.id)}
              editable={draft}
              dirty={dirty}
              onMoveInside={(index, step) => moveInside(truck.id, index, step)}
              onMoveTo={moveTo}
            />
          ))}

          {unassigned.length > 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-4">
              <h3 className="text-sm font-semibold text-slate-900">Not on a truck ({unassigned.length})</h3>
              <p className="mb-2 text-xs text-slate-500">The trucks were full or the shift was too short. Add them by hand if needed.</p>
              <ul className="divide-y divide-slate-100">
                {unassigned.map((stop) => (
                  <li key={stop.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <StopName stop={stop} />
                    {draft && (
                      <select
                        aria-label="Add to a truck"
                        className="rounded-lg border border-slate-300 px-2 py-1 text-xs"
                        value={UNASSIGNED}
                        onChange={(e) => moveTo(stop.id, e.target.value)}
                      >
                        <option value={UNASSIGNED}>Add to...</option>
                        {plan.trucks.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.registrationNumber}
                          </option>
                        ))}
                      </select>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirm === 'publish'}
        title="Send these routes to the drivers?"
        message="Each driver gets a route for that day with the stops in this order. Special pickups on a route are given to its driver. You cannot change the plan after this."
        confirmLabel="Send to drivers"
        loading={busy === 'publish'}
        onConfirm={() => run('publish')}
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        title="Delete this plan?"
        message={
          draft
            ? 'The optimized routes will be lost.'
            : "The drivers' routes made from this plan are removed too. This only works if no driver has started yet."
        }
        confirmLabel="Delete plan"
        loading={busy === 'delete'}
        onConfirm={() => run('delete')}
        onClose={() => setConfirm(null)}
      />
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  hint,
  highlight = false,
}: Readonly<{ icon: typeof Gauge; label: string; value: string; hint: string; highlight?: boolean }>) {
  return (
    <div className={`rounded-2xl border p-4 shadow-sm ${highlight ? 'border-brand-200 bg-brand-50' : 'border-slate-200 bg-white'}`}>
      <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <Icon className="size-4" /> {label}
      </p>
      <p className={`mt-1 text-xl font-bold ${highlight ? 'text-brand-700' : 'text-slate-900'}`}>{value}</p>
      <p className="text-xs text-slate-500">{hint}</p>
    </div>
  );
}

function StopName({ stop, number }: Readonly<{ stop: RouteStop; number?: number }>) {
  return (
    <span className="flex min-w-0 items-start gap-2">
      {number !== undefined && <span className="w-5 shrink-0 text-right font-semibold text-slate-400">{number}</span>}
      <span className="min-w-0">
        <span className={`block truncate ${stop.completedAt ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
          {stop.stopType === 'PICKUP' && <Package className="mr-1 inline size-3.5 text-amber-600" />}
          {stop.name}
        </span>
        <span className="text-xs text-slate-500">
          {stop.loadKg} kg{stop.completedAt ? ' · done' : ''}
        </span>
      </span>
    </span>
  );
}

interface TruckCardProps {
  truck: PlanTruck;
  color: string;
  stops: RouteStop[];
  otherTrucks: PlanTruck[];
  editable: boolean;
  dirty: boolean;
  onMoveInside: (index: number, step: -1 | 1) => void;
  onMoveTo: (stopId: number, to: string) => void;
}

function TruckCard({ truck, color, stops, otherTrucks, editable, dirty, onMoveInside, onMoveTo }: Readonly<TruckCardProps>) {
  // Load is worked out here, so it changes as soon as a stop is moved
  const load = stops.reduce((sum, s) => sum + s.loadKg, 0);
  const overCapacity = load > truck.capacityKg;
  const percent = Math.min(100, Math.round((load / truck.capacityKg) * 100));
  const done = stops.filter((s) => s.completedAt).length;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-mono font-semibold text-slate-900">
            <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: color }} />
            {truck.registrationNumber}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
            <UserRound className="size-3.5" /> {truck.driverName}
          </p>
        </div>
        <div className="text-right text-xs text-slate-500">
          {dirty ? (
            <p>Save to update</p>
          ) : (
            <>
              <p className="font-semibold text-slate-800">{truck.distanceKm} km</p>
              <p className={truck.overShift ? 'font-semibold text-red-600' : ''}>{formatMinutes(truck.minutes)}</p>
            </>
          )}
        </div>
      </div>

      {/* Load bar */}
      <div className="mt-3">
        <div className="flex justify-between text-xs">
          <span className={overCapacity ? 'font-semibold text-red-600' : 'text-slate-500'}>
            {load.toLocaleString()} / {truck.capacityKg.toLocaleString()} kg
          </span>
          <span className="text-slate-500">
            {stops.length} stops{truck.collectionRouteId ? ` · ${done} done` : ''}
          </span>
        </div>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className={`h-full ${overCapacity ? 'bg-red-500' : 'bg-brand-500'}`} style={{ width: `${percent}%` }} />
        </div>
        {overCapacity && <p className="mt-1 text-xs text-red-600">More than the truck can carry. Move some stops.</p>}
        {!dirty && truck.overShift && <p className="mt-1 text-xs text-red-600">Longer than the shift.</p>}
      </div>

      {stops.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">No stops. This truck is not needed.</p>
      ) : (
        <ol className="mt-3 divide-y divide-slate-100">
          {stops.map((stop, index) => (
            <li key={stop.id} className="flex items-center justify-between gap-2 py-1.5 text-sm">
              <StopName stop={stop} number={index + 1} />
              {editable && (
                <span className="flex shrink-0 items-center gap-0.5">
                  <button
                    onClick={() => onMoveInside(index, -1)}
                    disabled={index === 0}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                    aria-label="Move up"
                  >
                    <ArrowUp className="size-3.5" />
                  </button>
                  <button
                    onClick={() => onMoveInside(index, 1)}
                    disabled={index === stops.length - 1}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                    aria-label="Move down"
                  >
                    <ArrowDown className="size-3.5" />
                  </button>
                  <select
                    aria-label="Move to another truck"
                    className="ml-1 w-20 rounded-lg border border-slate-300 px-1 py-0.5 text-xs"
                    value=""
                    onChange={(e) => onMoveTo(stop.id, e.target.value)}
                  >
                    <option value="">Move...</option>
                    {otherTrucks.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.registrationNumber}
                      </option>
                    ))}
                    <option value={UNASSIGNED}>Leave out</option>
                  </select>
                </span>
              )}
              {!editable && stop.completedAt && <CircleCheck className="size-4 shrink-0 text-brand-600" />}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}