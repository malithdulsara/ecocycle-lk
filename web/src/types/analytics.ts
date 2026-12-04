// Analytics dashboard (Step 17). Shapes match the backend's analytics DTOs.

// Filters as they are kept in the page URL. '' = all.
export interface AnalyticsFilters {
  from: string; // 2026-11-01
  to: string;
  councilId: string;
  wardId: string;
  wasteTypeId: string;
  truckId: string;
}

export interface OverviewKpis {
  scheduledCollections: number;
  completedCollections: number;
  missedCollections: number;
  completionRate: number;
  wardsServed: number;
  wardsScheduled: number;
  coverageRate: number;
  routesCompleted: number;
  pickupsCompleted: number;
  tonnageKg: number;
  recycledKg: number;
  recyclingRate: number;
  complaints: number;
  openComplaints: number;
}

export interface DailyPoint {
  date: string;
  scheduled: number;
  completed: number;
  tonnageKg: number;
  recycledKg: number;
}

export interface WardRow {
  wardId: number;
  wardName: string;
  councilId: number;
  councilName: string;
  scheduled: number;
  completed: number;
  completionRate: number;
  tonnageKg: number;
  recycledKg: number;
  complaints: number;
}

export interface WasteTypeRow {
  wasteTypeId: number | null; // null = "Mixed" (route plans for all waste types)
  name: string;
  color: string;
  collectedKg: number;
  recycledKg: number;
}

export interface Overview {
  kpis: OverviewKpis;
  daily: DailyPoint[];
  wards: WardRow[];
  wasteTypes: WasteTypeRow[];
}

export interface CountRow {
  key: string;
  count: number;
}

export interface ComplaintStats {
  total: number;
  open: number;
  overdue: number;
  resolved: number;
  rejected: number;
  averageResolutionHours: number | null;
  slaCompliance: number | null;
  byCategory: CountRow[];
  byStatus: CountRow[];
  daily: { date: string; opened: number; resolved: number }[];
}

export interface MaterialRow {
  wasteTypeId: number;
  name: string;
  color: string;
  kg: number;
  points: number;
}

export interface CentreRow {
  centreId: number;
  name: string;
  dropOffs: number;
  kg: number;
  points: number;
}

export interface RecyclingStats {
  activeParticipants: number;
  dropOffs: number;
  pendingReview: number;
  recycledKg: number;
  pointsIssued: number;
  pointsRedeemed: number;
  materials: MaterialRow[];
  topCentres: CentreRow[];
  daily: { date: string; kg: number; points: number }[];
}

export interface TruckRow {
  truckId: number;
  registrationNumber: string;
  trips: number;
  distanceKm: number;
  fuelLitres: number;
  collectedKg: number;
}

export interface FleetStats {
  trips: number;
  distanceKm: number;
  fuelLitres: number;
  collectedKg: number;
  optimizedPlans: number;
  optimizedKm: number;
  baselineKm: number;
  savedKm: number;
  savedPercent: number;
  trucks: TruckRow[];
}

export type ExportFormat = 'csv' | 'pdf';