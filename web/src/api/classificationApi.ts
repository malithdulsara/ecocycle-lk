import { api } from './client';
import type { ApiResponse } from '../types/api';
import type { Classification, ClassificationSummary } from '../types/classification';

// Admin: photos people checked with the AI in the mobile app
export const classificationApi = {
  // wrongOnly = only the photos users corrected (latest 200)
  async getAll(wrongOnly: boolean): Promise<Classification[]> {
    const response = await api.get<ApiResponse<Classification[]>>('/classifications', { params: { wrongOnly } });
    return response.data.data;
  },

  async getSummary(): Promise<ClassificationSummary> {
    const response = await api.get<ApiResponse<ClassificationSummary>>('/classifications/summary');
    return response.data.data;
  },
};