import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarPlus, Route, TrendingDown, Truck } from 'lucide-react';
import { routingApi } from '../../api/routingApi';
import { EmptyState } from '../../components/EmptyState';
import { PlanStatusBadge } from '../../components/routing/PlanStatusBadge';
import { Button } from '../../components/ui/Button';
import { TextInput } from '../../components/ui/form';
import { useApiData } from '../../hooks/useApiData';
import { todayIso } from '../../utils/schedule';
import { formatMinutes, savingPercent } from '../../utils/routing';
import { NewPlanModal } from './NewPlanModal';

// Officer / admin: the route plans of a day
export function PlansTab() {
  const navigate = useNavigate();
  const [date, setDate] = useState(todayIso());
  const loadPlans = useCallback(() => routingApi.getPlans(date), [date]);
  const { data: plans, loading } = useApiData(loadPlans, []);
  const [creating, setCreating] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="w-full max-w-xs">
          <TextInput id="plans-date" label="Day" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <Button onClick={() => setCreating(true)}>
          <CalendarPlus className="size-4" /> Optimize routes
        </Button>
      </div>

      {!loading && plans.length === 0 && (
        <EmptyState
          icon={Route}
          title="No route plans on this day"
          message="Choose a ward and trucks, and the system finds the shortest routes."
        />
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {plans.map((plan) => {
          const saving = savingPercent(plan);
          const usedTrucks = plan.trucks.filter((t) => t.stops.length > 0).length;
          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => navigate(`/route-optimization/${plan.id}`)}
              className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-brand-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">{plan.wardName}</p>
                  <p className="text-sm text-slate-500">
                    {plan.councilName}
                    {plan.wasteTypeName ? ` · ${plan.wasteTypeName}` : ''}
                  </p>
                </div>
                <PlanStatusBadge status={plan.status} />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Distance</p>
                  <p className="font-semibold text-slate-900">{plan.totalDistanceKm} km</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Time</p>
                  <p className="font-semibold text-slate-900">{formatMinutes(plan.totalMinutes)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Stops</p>
                  <p className="font-semibold text-slate-900">{plan.stopCount - plan.unassigned.length}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <Truck className="size-4 text-slate-400" /> {usedTrucks} truck{usedTrucks === 1 ? '' : 's'}
                </span>
                {saving > 0 && (
                  <span className="flex items-center gap-1 font-medium text-brand-700">
                    <TrendingDown className="size-4" /> {saving}% shorter
                  </span>
                )}
                <ArrowRight className="size-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
              </div>
            </button>
          );
        })}
      </div>

      {creating && (
        <NewPlanModal
          date={date}
          onClose={() => setCreating(false)}
          onCreated={(plan) => navigate(`/route-optimization/${plan.id}`)}
        />
      )}
    </div>
  );
}