import { api } from './client';
import type { ApiResponse } from '../types/api';
import type {
  AnalyticsFilters,
  ComplaintStats,
  ExportFormat,
  FleetStats,
  Overview,
  RecyclingStats,
} from '../types/analytics';

// Only the filters that are set ('' = all is left out)
function toParams(filters: AnalyticsFilters): Record<string, string> {
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      params[key] = value;
    }
  }
  return params;
}

async function get<T>(url: string, filters: AnalyticsFilters): Promise<T> {
  const response = await api.get<ApiResponse<T>>(url, { params: toParams(filters) });
  return response.data.data;
}

export const analyticsApi = {
  getOverview: (filters: AnalyticsFilters) => get<Overview>('/analytics/overview', filters),
  getComplaints: (filters: AnalyticsFilters) => get<ComplaintStats>('/analytics/complaints', filters),
  getRecycling: (filters: AnalyticsFilters) => get<RecyclingStats>('/analytics/recycling', filters),
  getFleet: (filters: AnalyticsFilters) => get<FleetStats>('/analytics/fleet', filters),

  // Downloads the report as a file (CSV opens in Excel)
  async download(filters: AnalyticsFilters, format: ExportFormat): Promise<void> {
    const response = await api.get<Blob>('/analytics/export', {
      params: { ...toParams(filters), format },
      responseType: 'blob',
      timeout: 60_000,
    });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ecocycle-report-${filters.from}-to-${filters.to}.${format}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};