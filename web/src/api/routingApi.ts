import { api } from './client';
import type { ApiResponse } from '../types/api';
import type {
  CollectionPoint,
  PlanLayoutRequest,
  PointRequest,
  RoutePlan,
  RoutePlanRequest,
  RouteSite,
  RouteStop,
  SiteRequest,
} from '../types/routing';

async function get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const response = await api.get<ApiResponse<T>>(url, { params });
  return response.data.data;
}

export const routingApi = {
  // ----- Depots and disposal sites (officer + admin) -----
  getSites: (councilId: number) => get<RouteSite[]>('/route-sites', { councilId }),

  async createSite(request: SiteRequest): Promise<RouteSite> {
    const response = await api.post<ApiResponse<RouteSite>>('/route-sites', request);
    return response.data.data;
  },

  async deleteSite(id: number): Promise<void> {
    await api.delete(`/route-sites/${id}`);
  },

  // ----- Collection points -----
  getPoints: (wardId: number) => get<CollectionPoint[]>('/collection-points', { wardId }),

  async createPoint(wardId: number, request: PointRequest): Promise<CollectionPoint> {
    const response = await api.post<ApiResponse<CollectionPoint>>('/collection-points', request, { params: { wardId } });
    return response.data.data;
  },

  async updatePoint(id: number, request: PointRequest): Promise<CollectionPoint> {
    const response = await api.put<ApiResponse<CollectionPoint>>(`/collection-points/${id}`, request);
    return response.data.data;
  },

  async deletePoint(id: number): Promise<void> {
    await api.delete(`/collection-points/${id}`);
  },

  // ----- Route plans -----
  getPlans: (date: string) => get<RoutePlan[]>('/route-plans', { date }),

  getPlan: (id: number) => get<RoutePlan>(`/route-plans/${id}`),

  // Runs the optimizer: can take up to about 20 seconds
  async createPlan(request: RoutePlanRequest): Promise<RoutePlan> {
    const response = await api.post<ApiResponse<RoutePlan>>('/route-plans', request, { timeout: 90_000 });
    return response.data.data;
  },

  async saveLayout(id: number, request: PlanLayoutRequest): Promise<RoutePlan> {
    const response = await api.put<ApiResponse<RoutePlan>>(`/route-plans/${id}/stops`, request);
    return response.data.data;
  },

  async publish(id: number): Promise<RoutePlan> {
    const response = await api.post<ApiResponse<RoutePlan>>(`/route-plans/${id}/publish`);
    return response.data.data;
  },

  async deletePlan(id: number): Promise<void> {
    await api.delete(`/route-plans/${id}`);
  },

  // ----- A driver's route: stops in order -----
  getRouteStops: (routeId: number) => get<RouteStop[]>(`/routes/${routeId}/stops`),

  async completeStop(routeId: number, stopId: number): Promise<RouteStop> {
    const response = await api.post<ApiResponse<RouteStop>>(`/routes/${routeId}/stops/${stopId}/complete`);
    return response.data.data;
  },
};