import type { RouteStatus } from './tracking';

// One truck + one driver collecting in one ward on one day
export interface CollectionRoute {
  id: number;
  routeDate: string; // "2026-12-01"
  status: RouteStatus;
  truckId: number;
  registrationNumber: string;
  driverId: number;
  driverName: string;
  wardId: number;
  wardName: string;
  councilName: string;
  startedAt: string | null;
  finishedAt: string | null;
}

export type RouteIssueType =
  | 'TRUCK_BREAKDOWN'
  | 'ROAD_BLOCKED'
  | 'NO_ACCESS'
  | 'BIN_OVERFLOWING'
  | 'WRONG_WASTE'
  | 'ILLEGAL_DUMPING'
  | 'OTHER';

export type RouteIssueStatus = 'OPEN' | 'RESOLVED';

// A problem the driver reported from the road
export interface RouteIssue {
  id: number;
  type: RouteIssueType;
  status: RouteIssueStatus;
  description: string;
  latitude: number | null;
  longitude: number | null;
  photoFileName: string | null;
  driverId: number;
  driverName: string;
  driverPhone: string | null;
  routeId: number | null;
  registrationNumber: string | null;
  pickupId: number | null;
  pickupAddress: string | null;
  wardId: number | null;
  wardName: string | null;
  councilName: string | null;
  resolutionNote: string | null;
  resolvedByName: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface CreateRouteIssueRequest {
  type: RouteIssueType;
  description: string;
  routeId: number | null;
  pickupId: number | null;
  latitude: number | null;
  longitude: number | null;
  photoFileName: string | null;
}

export interface LocationUpdate {
  latitude: number;
  longitude: number;
  speedKmh: number | null;
  heading: number | null;
}
// Step 16: one stop of a route in the optimized order
export interface RouteStop {
  id: number;
  sequence: number;
  stopType: 'POINT' | 'PICKUP';
  name: string;
  latitude: number;
  longitude: number;
  loadKg: number;
  pickupRequestId: number | null;
  completedAt: string | null;
}