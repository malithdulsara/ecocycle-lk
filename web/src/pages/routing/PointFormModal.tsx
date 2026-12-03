import { useState, type SubmitEvent } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../api/client';
import { routingApi } from '../../api/routingApi';
import { Button } from '../../components/ui/Button';
import { TextInput } from '../../components/ui/form';
import { Modal } from '../../components/ui/Modal';
import type { LatLng } from '../../components/map/LocationMap';
import type { CollectionPoint } from '../../types/routing';

interface Props {
  wardId: number;
  point: CollectionPoint | null; // null = new point
  location: LatLng; // where the officer clicked (or the point's place when editing)
  onClose: () => void;
  onSaved: () => void;
}

// Add or edit one collection point of a ward
export function PointFormModal({ wardId, point, location, onClose, onSaved }: Readonly<Props>) {
  const [name, setName] = useState(point?.name ?? '');
  const [estimatedKg, setEstimatedKg] = useState(String(point?.estimatedKg ?? 50));
  const [active, setActive] = useState(point?.active ?? true);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      const request = { name, estimatedKg: Number(estimatedKg), active, ...location };
      if (point) {
        await routingApi.updatePoint(point.id, request);
      } else {
        await routingApi.createPoint(wardId, request);
      }
      toast.success(point ? 'Collection point saved' : 'Collection point added');
      onSaved();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title={point ? 'Edit collection point' : 'New collection point'}
      description={`At ${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextInput
          id="point-name"
          label="Name"
          placeholder="e.g. Station Road, near the temple"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={150}
          required
          autoFocus
        />
        <TextInput
          id="point-kg"
          label="Waste on one visit (kg, about)"
          type="number"
          min={1}
          max={20000}
          value={estimatedKg}
          onChange={(e) => setEstimatedKg(e.target.value)}
          hint="Used to fill each truck without going over its capacity."
          required
        />
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-4" />
          Include this point when optimizing routes
        </label>
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}