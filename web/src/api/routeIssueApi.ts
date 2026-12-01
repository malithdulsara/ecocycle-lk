import { api } from './client';
import type { ApiResponse } from '../types/api';
import type { RouteIssue, RouteIssueStatus } from '../types/routeIssue';

// Council officer / admin: problems drivers reported from the road
export const routeIssueApi = {
  // status left out = all (latest 200)
  async getAll(status?: RouteIssueStatus): Promise<RouteIssue[]> {
    const response = await api.get<ApiResponse<RouteIssue[]>>('/route-issues', { params: { status } });
    return response.data.data;
  },

  async resolve(id: number, note: string): Promise<RouteIssue> {
    const response = await api.post<ApiResponse<RouteIssue>>(`/route-issues/${id}/resolve`, { note });
    return response.data.data;
  },
};