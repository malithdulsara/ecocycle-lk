export type RouteStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED';

// Where a truck is now (from the API and the live WebSocket messages)
export interface TruckPosition {
  truckId: number;
  registrationNumber: string;
  councilName: string;
  routeId: number | null;
  routeStatus: RouteStatus | null;
  wardId: number | null;
  wardName: string | null;
  driverName: string | null;
  latitude: number | null; // null = no GPS point yet
  longitude: number | null;
  speedKmh: number | null;
  heading: number | null;
  lastSeenAt: string | null;
}

export interface TruckEta {
  truck: TruckPosition;
  distanceKm: number | null;
  etaMinutes: number | null;
}

// Trucks working in my ward right now
export interface WardTrucks {
  wardId: number;
  wardName: string;
  homeLatitude: number;
  homeLongitude: number;
  trucks: TruckEta[];
}