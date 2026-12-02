import { api } from './client';
import type { ApiResponse } from '@/types/api';
import type { Classification, ClassifyResult, FeedbackRequest, PhoneLocation } from '@/types/classification';

// "What bin does this go in?": the photo goes to the backend, which asks the AI service
export const classificationApi = {
  async classify(uri: string, mimeType: string, location: PhoneLocation | null): Promise<ClassifyResult> {
    const name = uri.split('/').pop() ?? 'photo.jpg';
    const body = new FormData();
    if (uri.startsWith('blob:') || uri.startsWith('data:')) {
      // Web browser (testing only)
      body.append('file', await (await fetch(uri)).blob(), name);
    } else {
      // React Native sends the file straight from its uri
      body.append('file', { uri, name, type: mimeType } as unknown as Blob);
    }
    if (location) {
      body.append('latitude', String(location.latitude));
      body.append('longitude', String(location.longitude));
    }
    const response = await api.post<ApiResponse<ClassifyResult>>('/classifications', body, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 30_000, // uploading a photo on a slow connection can take a while
    });
    return response.data.data;
  },

  async giveFeedback(id: number, request: FeedbackRequest): Promise<ClassifyResult> {
    const response = await api.post<ApiResponse<ClassifyResult>>(`/classifications/${id}/feedback`, request);
    return response.data.data;
  },

  async getMine(): Promise<Classification[]> {
    const response = await api.get<ApiResponse<Classification[]>>('/classifications/my');
    return response.data.data;
  },
};