import { useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { councilApi } from '../../api/councilApi';
import { scheduleApi } from '../../api/scheduleApi';
import { truckApi } from '../../api/truckApi';
import { wardApi } from '../../api/wardApi';
import { Button } from '../../components/ui/Button';
import { SelectInput, TextInput, type SelectOption } from '../../components/ui/form';
import { useApiData } from '../../hooks/useApiData';
import type { AnalyticsFilters } from '../../types/analytics';
import type { Ward } from '../../types/admin';
import { DATE_PRESETS, defaultFilters } from '../../utils/analytics';

interface Props {
  filters: AnalyticsFilters;
  onChange: (changes: Partial<AnalyticsFilters>) => void;
  showTruck: boolean; // trucks are only for council officers and admins
}

const noWards = (): Promise<Ward[]> => Promise.resolve([]);

// Date range + council / ward / waste type / truck (SRS FR-AN-06)
export function AnalyticsFiltersBar({ filters, onChange, showTruck }: Readonly<Props>) {
  const { data: councils } = useApiData(councilApi.getAll, []);
  const { data: wasteTypes } = useApiData(scheduleApi.getWasteTypes, []);
  const loadTrucks = useCallback(() => (showTruck ? truckApi.getAll() : Promise.resolve([])), [showTruck]);
  const { data: trucks } = useApiData(loadTrucks, []);
  const loadWards = useCallback(
    () => (filters.councilId ? wardApi.getByCouncil(Number(filters.councilId)) : noWards()),
    [filters.councilId],
  );
  const { data: wards } = useApiData(loadWards, []);

  const councilOptions: SelectOption[] = [
    { value: '', label: 'All councils' },
    ...councils.map((c) => ({ value: String(c.id), label: c.name })),
  ];
  const wardOptions: SelectOption[] = [
    { value: '', label: filters.councilId ? 'All wards' : 'Choose a council first' },
    ...wards.map((w) => ({ value: String(w.id), label: `${w.name} (${w.wardCode})` })),
  ];
  const wasteTypeOptions: SelectOption[] = [
    { value: '', label: 'All waste types' },
    ...wasteTypes.map((t) => ({ value: String(t.id), label: t.name })),
  ];
  const truckOptions: SelectOption[] = [
    { value: '', label: 'All trucks' },
    ...trucks
      .filter((t) => !filters.councilId || String(t.councilId) === filters.councilId)
      .map((t) => ({ value: String(t.id), label: t.registrationNumber })),
  ];

  const activePreset = DATE_PRESETS.find((p) => {
    const range = p.range();
    return range.from === filters.from && range.to === filters.to;
  });

  return (
    <div className="mb-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        {DATE_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onChange(preset.range())}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              activePreset === preset
                ? 'bg-brand-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {preset.label}
          </button>
        ))}
                <Button variant="ghost" className="ml-auto px-3! py-1.5!" onClick={() => onChange(defaultFilters())}>
          <RotateCcw className="size-4" /> Reset
        </Button>
      </div>

      <div className={`grid gap-3 sm:grid-cols-2 ${showTruck ? 'lg:grid-cols-6' : 'lg:grid-cols-5'}`}>
        <TextInput
          id="an-from"
          label="From"
          type="date"
          value={filters.from}
          max={filters.to}
          onChange={(e) => e.target.value && onChange({ from: e.target.value })}
        />
        <TextInput
          id="an-to"
          label="To"
          type="date"
          value={filters.to}
          min={filters.from}
          onChange={(e) => e.target.value && onChange({ to: e.target.value })}
        />
        <SelectInput
          id="an-council"
          label="Council"
          options={councilOptions}
          value={filters.councilId}
          // A new council: the old ward and truck do not belong to it
          onChange={(e) => onChange({ councilId: e.target.value, wardId: '', truckId: '' })}
        />
        <SelectInput
          id="an-ward"
          label="Ward"
          options={wardOptions}
          value={filters.wardId}
          disabled={!filters.councilId}
          onChange={(e) => onChange({ wardId: e.target.value })}
        />
        <SelectInput
          id="an-type"
          label="Waste type"
          options={wasteTypeOptions}
          value={filters.wasteTypeId}
          onChange={(e) => onChange({ wasteTypeId: e.target.value })}
        />
        {showTruck && (
          <SelectInput
            id="an-truck"
            label="Truck"
            options={truckOptions}
            value={filters.truckId}
            onChange={(e) => onChange({ truckId: e.target.value })}
          />
        )}
      </div>
    </div>
  );
}