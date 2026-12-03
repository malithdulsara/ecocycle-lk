import { useCallback, useState } from 'react';
import { Building2, MapPin, MapPinPlus, Pencil, Trash2, Warehouse } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../api/client';
import { councilApi } from '../../api/councilApi';
import { routingApi } from '../../api/routingApi';
import { wardApi } from '../../api/wardApi';
import { EmptyState } from '../../components/EmptyState';
import type { LatLng } from '../../components/map/LocationMap';
import { RouteMap, type MapStop } from '../../components/routing/RouteMap';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { SelectInput } from '../../components/ui/form';
import { useApiData } from '../../hooks/useApiData';
import type { CollectionPoint, RouteSite, SiteType } from '../../types/routing';
import { PointFormModal } from './PointFormModal';
import { SiteFormModal } from './SiteFormModal';

type ClickMode = 'POINT' | SiteType | null;

const NO_POINTS: CollectionPoint[] = [];
const NO_SITES: RouteSite[] = [];

// Officer / admin: collection points of each ward, and the council's depots and disposal sites
export function PointsSetupTab() {
  const { data: councils } = useApiData(councilApi.getAll, []);
  const [councilId, setCouncilId] = useState('');
  const selectedCouncilId = councils.some((c) => c.id === Number(councilId)) ? Number(councilId) : (councils[0]?.id ?? null);

  const loadWards = useCallback(
    () => (selectedCouncilId ? wardApi.getByCouncil(selectedCouncilId) : Promise.resolve([])),
    [selectedCouncilId],
  );
  const { data: wards } = useApiData(loadWards, []);
  const [wardId, setWardId] = useState('');
  const ward = wards.find((w) => w.id === Number(wardId)) ?? wards[0] ?? null;

  const loadSites = useCallback(
    () => (selectedCouncilId ? routingApi.getSites(selectedCouncilId) : Promise.resolve(NO_SITES)),
    [selectedCouncilId],
  );
  const { data: sites, reload: reloadSites } = useApiData(loadSites, NO_SITES);

  const wardIdValue = ward?.id ?? null;
  const loadPoints = useCallback(
    () => (wardIdValue ? routingApi.getPoints(wardIdValue) : Promise.resolve(NO_POINTS)),
    [wardIdValue],
  );
  const { data: points, reload: reloadPoints } = useApiData(loadPoints, NO_POINTS);

  const [mode, setMode] = useState<ClickMode>(null);
  const [clicked, setClicked] = useState<LatLng | null>(null);
  const [editing, setEditing] = useState<CollectionPoint | null>(null);
  const [deletingPoint, setDeletingPoint] = useState<CollectionPoint | null>(null);
  const [deletingSite, setDeletingSite] = useState<RouteSite | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirmDelete() {
    setBusy(true);
    try {
      if (deletingPoint) {
        await routingApi.deletePoint(deletingPoint.id);
        toast.success('Collection point deleted');
        reloadPoints();
      } else if (deletingSite) {
        await routingApi.deleteSite(deletingSite.id);
        toast.success('Place deleted');
        reloadSites();
      }
      setDeletingPoint(null);
      setDeletingSite(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  if (councils.length === 0) {
    return <EmptyState icon={Building2} title="No councils yet" message="An admin must add a council and its wards first." />;
  }

  const mapStops: MapStop[] = points.map((p) => ({
    key: `point-${p.id}`,
    latitude: p.latitude,
    longitude: p.longitude,
    label: `${p.name} · ${p.estimatedKg} kg${p.active ? '' : ' · not used'}`,
    color: '#059669',
    faded: !p.active,
  }));
  const totalKg = points.filter((p) => p.active).reduce((sum, p) => sum + p.estimatedKg, 0);
  const modeHelp: Record<Exclude<ClickMode, null>, string> = {
    POINT: 'Click the map where the truck should stop.',
    DEPOT: 'Click the map where the depot is.',
    DISPOSAL: 'Click the map where the disposal site is.',
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:max-w-2xl">
        <SelectInput
          id="setup-council"
          label="Council"
          options={councils.map((c) => ({ value: String(c.id), label: c.name }))}
          value={String(selectedCouncilId ?? '')}
          onChange={(e) => setCouncilId(e.target.value)}
        />
        <SelectInput
          id="setup-ward"
          label="Ward"
          options={wards.map((w) => ({ value: String(w.id), label: `${w.name} (${w.wardCode})` }))}
          value={String(ward?.id ?? '')}
          onChange={(e) => setWardId(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant={mode === 'POINT' ? 'primary' : 'secondary'} disabled={!ward} onClick={() => setMode(mode === 'POINT' ? null : 'POINT')}>
          <MapPinPlus className="size-4" /> Add collection point
        </Button>
        <Button variant={mode === 'DEPOT' ? 'primary' : 'secondary'} onClick={() => setMode(mode === 'DEPOT' ? null : 'DEPOT')}>
          <Warehouse className="size-4" /> Add depot
        </Button>
        <Button
          variant={mode === 'DISPOSAL' ? 'primary' : 'secondary'}
          onClick={() => setMode(mode === 'DISPOSAL' ? null : 'DISPOSAL')}
        >
          <Trash2 className="size-4" /> Add disposal site
        </Button>
        {mode && <span className="text-sm font-medium text-brand-700">{modeHelp[mode]}</span>}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
        <RouteMap
          sites={sites}
          stops={mapStops}
          boundary={ward?.boundary}
          onMapClick={mode ? setClicked : undefined}
        />

        <div className="space-y-4">
          {/* Depots and disposal sites */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="mb-2 text-sm font-semibold text-slate-900">Depots (D) and disposal sites (U)</h3>
            {sites.length === 0 && <p className="text-sm text-slate-500">None yet. Add at least one depot.</p>}
            <ul className="divide-y divide-slate-100">
              {sites.map((site) => (
                <li key={site.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-slate-800">{site.name}</span>
                    <span className="text-xs text-slate-500">{site.siteType === 'DEPOT' ? 'Depot' : 'Disposal site'}</span>
                  </span>
                  <button
                    onClick={() => setDeletingSite(site)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label={`Delete ${site.name}`}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Collection points */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900">Collection points ({points.length})</h3>
            <p className="mb-2 text-xs text-slate-500">About {totalKg.toLocaleString()} kg on one round</p>
            {points.length === 0 && (
              <p className="flex items-center gap-2 text-sm text-slate-500">
                <MapPin className="size-4" /> Click "Add collection point", then the map.
              </p>
            )}
            <ul className="max-h-[40vh] divide-y divide-slate-100 overflow-y-auto">
              {points.map((point, index) => (
                <li key={point.id} className={`flex items-center justify-between gap-2 py-2 text-sm ${point.active ? '' : 'opacity-50'}`}>
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-slate-800">
                      {index + 1}. {point.name}
                    </span>
                    <span className="text-xs text-slate-500">
                      {point.estimatedKg} kg{point.active ? '' : ' · not used'}
                    </span>
                  </span>
                  <span className="flex shrink-0">
                    <button
                      onClick={() => setEditing(point)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      aria-label={`Edit ${point.name}`}
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      onClick={() => setDeletingPoint(point)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      aria-label={`Delete ${point.name}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {clicked && mode === 'POINT' && ward && (
        <PointFormModal
          wardId={ward.id}
          point={null}
          location={clicked}
          onClose={() => setClicked(null)}
          onSaved={() => {
            setClicked(null);
            reloadPoints();
          }}
        />
      )}
      {clicked && (mode === 'DEPOT' || mode === 'DISPOSAL') && selectedCouncilId && (
        <SiteFormModal
          councilId={selectedCouncilId}
          siteType={mode}
          location={clicked}
          onClose={() => setClicked(null)}
          onSaved={() => {
            setClicked(null);
            setMode(null);
            reloadSites();
          }}
        />
      )}
      {editing && ward && (
        <PointFormModal
          wardId={ward.id}
          point={editing}
          location={{ latitude: editing.latitude, longitude: editing.longitude }}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reloadPoints();
          }}
        />
      )}

      <ConfirmDialog
        open={deletingPoint !== null || deletingSite !== null}
        title={deletingPoint ? 'Delete this collection point?' : 'Delete this place?'}
        message={deletingPoint?.name ?? deletingSite?.name ?? ''}
        confirmLabel="Delete"
        loading={busy}
        onConfirm={confirmDelete}
        onClose={() => {
          setDeletingPoint(null);
          setDeletingSite(null);
        }}
      />
    </div>
  );
}