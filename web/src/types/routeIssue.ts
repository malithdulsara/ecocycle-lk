export type RouteIssueType =
  | 'TRUCK_BREAKDOWN'
  | 'ROAD_BLOCKED'
  | 'NO_ACCESS'
  | 'BIN_OVERFLOWING'
  | 'WRONG_WASTE'
  | 'ILLEGAL_DUMPING'
  | 'OTHER';

export type RouteIssueStatus = 'OPEN' | 'RESOLVED';

// A problem a driver reported from the road (sent from the mobile app)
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