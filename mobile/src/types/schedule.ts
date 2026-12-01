export interface WasteType {
  id: number;
  code: string;
  name: string;
  description: string | null;
  color: string; // "#16a34a"
  recyclable: boolean;
}

export type CollectionStatus = 'SCHEDULED' | 'CANCELLED' | 'RESCHEDULED';

// One collection on a real date (holiday changes already applied by the backend)
export interface UpcomingCollection {
  date: string; // "2026-12-02"
  originalDate: string | null; // set when a holiday moved it
  wasteType: WasteType;
  startTime: string; // "07:00:00"
  endTime: string;
  status: CollectionStatus;
  note: string | null;
}

export interface WardCollections {
  wardId: number;
  wardName: string;
  councilName: string;
  collections: UpcomingCollection[];
}