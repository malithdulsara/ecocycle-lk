import { useCallback, useState, type SubmitEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../api/client';
import { councilApi } from '../../api/councilApi';
import { routingApi } from '../../api/routingApi';
import { scheduleApi } from '../../api/scheduleApi';
import { truckApi } from '../../api/truckApi';
import { userApi } from '../../api/userApi';
import { wardApi } from '../../api/wardApi';
import { Button } from '../../components/ui/Button';
import { SelectInput, TextInput } from '../../components/ui/form';
import { Modal } from '../../components/ui/Modal';
import { useApiData } from '../../hooks/useApiData';
import type { RoutePlan, RouteSite } from '../../types/routing';
import { todayIso } from '../../utils/schedule';

interface Props {
  date: string;
  onClose: () => void;
  onCreated: (plan: RoutePlan) => void;
}

const NO_SITES: RouteSite[] = [];

// Officer / admin: choose a ward, a day and the trucks, then run the optimizer
export function NewPlanModal({ date, onClose, onCreated }: Readonly<Props>) {
  const { data: councils } = useApiData(councilApi.getAll, []);
  const { data: allTrucks } = useApiData(truckApi.getAll, []);
  const { data: drivers } = useApiData(userApi.getDrivers, []);
  const { data: wasteTypes } = useApiData(scheduleApi.getWasteTypes, []);

  const [planDate, setPlanDate] = useState(date < todayIso() ? todayIso() : date);
  const [councilId, setCouncilId] = useState('');
  const [wardId, setWardId] = useState('');
  const [wasteTypeId, setWasteTypeId] = useState('');
  const [depotId, setDepotId] = useState('');
  const [disposalId, setDisposalId] = useState('');
  const [shiftHours, setShiftHours] = useState('8');
  // Chosen trucks: truck id -> driver id
  const [chosen, setChosen] = useState<Record<number, string>>({});
  const [running, setRunning] = useState(false);

  const council = councils.find((c) => c.id === Number(councilId)) ?? councils[0] ?? null;
  const selectedCouncilId = council?.id ?? null;

  const loadWards = useCallback(
    () => (selectedCouncilId ? wardApi.getByCouncil(selectedCouncilId) : Promise.resolve([])),
    [selectedCouncilId],
  );
  const { data: wards } = useApiData(loadWards, []);
  const loadSites = useCallback(
    () => (selectedCouncilId ? routingApi.getSites(selectedCouncilId) : Promise.resolve(NO_SITES)),
    [selectedCouncilId],
  );
  const { data: sites } = useApiData(loadSites, NO_SITES);

  const ward = wards.find((w) => w.id === Number(wardId)) ?? wards[0] ?? null;
  const depots = sites.filter((s) => s.siteType === 'DEPOT');
  const disposals = sites.filter((s) => s.siteType === 'DISPOSAL');
  const depot = depots.find((s) => s.id === Number(depotId)) ?? depots[0] ?? null;
  const trucks = allTrucks.filter((t) => t.active && t.councilId === selectedCouncilId);
  const chosenTrucks = trucks.filter((t) => chosen[t.id] !== undefined);

  function toggleTruck(truckId: number) {
    setChosen((current) => {
      const next = { ...current };
      if (next[truckId] === undefined) {
        // Give the first driver who is not driving another chosen truck
        const used = new Set(Object.values(next));
        next[truckId] = String(drivers.find((d) => !used.has(String(d.id)))?.id ?? drivers[0]?.id ?? '');
      } else {
        delete next[truckId];
      }
      return next;
    });
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ward || !depot) {
      return;
    }
    setRunning(true);
    try {
      const plan = await routingApi.createPlan({
        planDate,
        wardId: ward.id,
        wasteTypeId: wasteTypeId ? Number(wasteTypeId) : null,
        depotId: depot.id,
        disposalSiteId: disposalId ? Number(disposalId) : null,
        shiftMinutes: Math.round(Number(shiftHours) * 60),
        trucks: chosenTrucks.map((t) => ({ truckId: t.id, driverId: Number(chosen[t.id]) })),
      });
      toast.success('Routes optimized');
      onCreated(plan);
    } catch (error) {
      toast.error(getErrorMessage(error));
      setRunning(false);
    }
  }

  const problems: string[] = [];
  if (wards.length === 0) problems.push('This council has no wards.');
  if (depots.length === 0) problems.push('Add a depot in the "Collection points & depots" tab.');
  if (trucks.length === 0) problems.push('This council has no trucks in use.');
  if (drivers.length === 0) problems.push('There are no active drivers.');
  const canRun = problems.length === 0 && chosenTrucks.length > 0 && chosenTrucks.every((t) => chosen[t.id]);

  return (
    <Modal open title="Optimize routes" description="Finds the shortest routes for the chosen trucks." onClose={onClose}>
      {running ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <Loader2 className="size-10 animate-spin text-brand-600" />
          <p className="font-semibold text-slate-900">Finding the best routes...</p>
          <p className="text-sm text-slate-500">This takes up to about 20 seconds.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              id="plan-date"
              label="Date"
              type="date"
              min={todayIso()}
              value={planDate}
              onChange={(e) => setPlanDate(e.target.value)}
              required
            />
            <SelectInput
              id="plan-council"
              label="Council"
              options={councils.map((c) => ({ value: String(c.id), label: c.name }))}
              value={String(selectedCouncilId ?? '')}
              onChange={(e) => {
                setCouncilId(e.target.value);
                setChosen({});
              }}
            />
            <SelectInput
              id="plan-ward"
              label="Ward"
              options={wards.map((w) => ({ value: String(w.id), label: w.name }))}
              value={String(ward?.id ?? '')}
              onChange={(e) => setWardId(e.target.value)}
            />
            <SelectInput
              id="plan-waste"
              label="Special pickups to include"
              options={[
                { value: '', label: 'All waste types' },
                ...wasteTypes.map((w) => ({ value: String(w.id), label: w.name })),
              ]}
              value={wasteTypeId}
              onChange={(e) => setWasteTypeId(e.target.value)}
            />
            <SelectInput
              id="plan-depot"
              label="Start from (depot)"
              options={depots.map((s) => ({ value: String(s.id), label: s.name }))}
              value={String(depot?.id ?? '')}
              onChange={(e) => setDepotId(e.target.value)}
            />
            <SelectInput
              id="plan-disposal"
              label="Finish at"
              options={[
                { value: '', label: 'Back to the depot' },
                ...disposals.map((s) => ({ value: String(s.id), label: s.name })),
              ]}
              value={disposalId}
              onChange={(e) => setDisposalId(e.target.value)}
            />
            <TextInput
              id="plan-shift"
              label="Shift length (hours)"
              type="number"
              min={1}
              max={12}
              step={0.5}
              value={shiftHours}
              onChange={(e) => setShiftHours(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-700">Trucks and drivers</p>
            {trucks.map((truck) => {
              const checked = chosen[truck.id] !== undefined;
              return (
                <div
                  key={truck.id}
                  className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 ${
                    checked ? 'border-brand-500 bg-brand-50/50' : 'border-slate-200'
                  }`}
                >
                  <label className="flex min-w-40 flex-1 items-center gap-2 text-sm">
                    <input type="checkbox" checked={checked} onChange={() => toggleTruck(truck.id)} className="size-4" />
                    <span className="font-mono font-semibold text-slate-900">{truck.registrationNumber}</span>
                    <span className="text-slate-500">{truck.capacityKg.toLocaleString()} kg</span>
                  </label>
                  {checked && (
                    <div className="w-48">
                      <SelectInput
                        id={`plan-driver-${truck.id}`}
                        options={drivers.map((d) => ({ value: String(d.id), label: d.fullName }))}
                        value={chosen[truck.id]}
                        onChange={(e) => setChosen((c) => ({ ...c, [truck.id]: e.target.value }))}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {problems.length > 0 && (
            <ul className="space-y-1 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!canRun}>
              Optimize
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}