// Step 16: route optimization

export type SiteType = 'DEPOT' | 'DISPOSAL';

// A depot (trucks start here) or a disposal site (trucks unload here)
export interface RouteSite {
  id: number;
  councilId: number;
  councilName: string;
  name: string;
  siteType: SiteType;
  latitude: number;
  longitude: number;
}

export interface SiteRequest {
  councilId: number;
  name: string;
  siteType: SiteType;
  latitude: number;
  longitude: number;
}

// A place in a ward where the truck stops to collect
export interface CollectionPoint {
  id: number;
  wardId: number;
  name: string;
  latitude: number;
  longitude: number;
  estimatedKg: number;
  active: boolean;
}

export interface PointRequest {
  name: string;
  latitude: number;
  longitude: number;
  estimatedKg: number;
  active: boolean;
}

export type PlanStatus = 'DRAFT' | 'PUBLISHED';
export type StopType = 'POINT' | 'PICKUP';

export interface RouteStop {
  id: number;
  sequence: number; // 1, 2, 3 ... (0 = not on a truck)
  stopType: StopType;
  name: string;
  latitude: number;
  longitude: number;
  loadKg: number;
  pickupRequestId: number | null;
  completedAt: string | null;
}

export interface PlanTruck {
  id: number; // plan truck id
  truckId: number;
  registrationNumber: string;
  capacityKg: number;
  driverId: number;
  driverName: string;
  distanceKm: number;
  minutes: number;
  loadKg: number;
  overCapacity: boolean;
  overShift: boolean;
  collectionRouteId: number | null;
  stops: RouteStop[];
}

export interface RoutePlan {
  id: number;
  planDate: string;
  status: PlanStatus;
  wardId: number;
  wardName: string;
  councilId: number;
  councilName: string;
  wasteTypeId: number | null;
  wasteTypeName: string | null;
  depot: RouteSite;
  disposalSite: RouteSite | null;
  shiftMinutes: number;
  totalDistanceKm: number;
  totalMinutes: number;
  baselineDistanceKm: number; // the same stops in list order, without optimization
  baselineMinutes: number;
  stopCount: number;
  createdByName: string;
  createdAt: string;
  publishedAt: string | null;
  trucks: PlanTruck[];
  unassigned: RouteStop[];
}

export interface RoutePlanRequest {
  planDate: string;
  wardId: number;
  wasteTypeId: number | null;
  depotId: number;
  disposalSiteId: number | null;
  shiftMinutes: number;
  trucks: { truckId: number; driverId: number }[];
}

// The full stop list of every truck, in order. Stops not listed become unassigned.
export interface PlanLayoutRequest {
  trucks: { planTruckId: number; stopIds: number[] }[];
}