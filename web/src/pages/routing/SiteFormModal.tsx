import { useState, type SubmitEvent } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../api/client';
import { routingApi } from '../../api/routingApi';
import { Button } from '../../components/ui/Button';
import { TextInput } from '../../components/ui/form';
import { Modal } from '../../components/ui/Modal';
import type { LatLng } from '../../components/map/LocationMap';
import type { SiteType } from '../../types/routing';

interface Props {
  councilId: number;
  siteType: SiteType;
  location: LatLng;
  onClose: () => void;
  onSaved: () => void;
}

// Add a depot or a disposal site of a council
export function SiteFormModal({ councilId, siteType, location, onClose, onSaved }: Readonly<Props>) {
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const label = siteType === 'DEPOT' ? 'depot' : 'disposal site';

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      await routingApi.createSite({ councilId, siteType, name, ...location });
      toast.success(`The ${label} was added`);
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
      title={`New ${label}`}
      description={siteType === 'DEPOT' ? 'Where the trucks start the day.' : 'Where the trucks unload at the end.'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextInput
          id="site-name"
          label="Name"
          placeholder={siteType === 'DEPOT' ? 'e.g. Council yard, Kirulapone' : 'e.g. Karadiyana compost yard'}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={150}
          required
          autoFocus
        />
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