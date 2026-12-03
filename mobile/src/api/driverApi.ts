import { api } from './client';
import type { ApiResponse } from '@/types/api';
import type { CollectionRoute, CreateRouteIssueRequest, LocationUpdate, RouteIssue, RouteStop } from '@/types/driver';
import type { PickupRequest } from '@/types/pickup';

// Everything the driver app reads and sends (photos go through fileApi in householdApi.ts)

async function get<T>(url: string): Promise<T> {
  const response = await api.get<ApiResponse<T>>(url);
  return response.data.data;
}

async function post<T>(url: string, body?: unknown): Promise<T> {
  const response = await api.post<ApiResponse<T>>(url, body);
  return response.data.data;
}

export const routeApi = {
  // Today's routes (and a route from an earlier day that was not finished)
  getMyToday: () => get<CollectionRoute[]>('/routes/my'),
  start: (id: number) => post<CollectionRoute>(`/routes/${id}/start`),
  finish: (id: number) => post<CollectionRoute>(`/routes/${id}/finish`),
};

// Step 16: the stops of a route in the optimized order (empty if the route was planned without stops)
export const routeStopApi = {
  getStops: (routeId: number) => get<RouteStop[]>(`/routes/${routeId}/stops`),
  complete: (routeId: number, stopId: number) => post<RouteStop>(`/routes/${routeId}/stops/${stopId}/complete`),
};

export const driverPickupApi = {
  // Special pickups given to me that are not collected yet
  getAssigned: () => get<PickupRequest[]>('/pickup-requests/assigned'),
  complete: (id: number) => post<PickupRequest>(`/pickup-requests/${id}/complete`),
};

export const issueApi = {
  getMine: () => get<RouteIssue[]>('/route-issues/my'),
  report: (request: CreateRouteIssueRequest) => post<RouteIssue>('/route-issues', request),
};

export const locationApi = {
  // The truck's GPS position while a route is in progress
  send: (update: LocationUpdate) => post<unknown>('/tracking/location', update),
};