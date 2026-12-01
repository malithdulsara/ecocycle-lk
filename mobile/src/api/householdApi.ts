import { api } from './client';
import type { Address } from '@/types/address';
import type { ApiResponse } from '@/types/api';
import type { Complaint, CreateComplaintRequest } from '@/types/complaint';
import type { CreatePickupRequest, PickupRequest } from '@/types/pickup';
import type { WardCollections, WasteType } from '@/types/schedule';
import type { WardTrucks } from '@/types/tracking';

// Everything a household reads and sends, except points (pointsApi) and notifications (notificationApi)

async function get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const response = await api.get<ApiResponse<T>>(url, { params });
  return response.data.data;
}

async function post<T>(url: string, body?: unknown): Promise<T> {
  const response = await api.post<ApiResponse<T>>(url, body);
  return response.data.data;
}

export const scheduleApi = {
  getMine: (days = 14) => get<WardCollections>('/schedules/my', { days }),
  getWasteTypes: () => get<WasteType[]>('/waste-types'),
};

export const addressApi = {
  getMine: () => get<Address[]>('/addresses'),
};

export const pickupApi = {
  getMine: () => get<PickupRequest[]>('/pickup-requests/my'),
  create: (request: CreatePickupRequest) => post<PickupRequest>('/pickup-requests', request),
  cancel: (id: number) => post<PickupRequest>(`/pickup-requests/${id}/cancel`),
};

export const complaintApi = {
  getMine: () => get<Complaint[]>('/complaints/my'),
  create: (request: CreateComplaintRequest) => post<Complaint>('/complaints', request),
};

export const trackingApi = {
  // Trucks in my ward right now, with arrival time
  getMyWard: () => get<WardTrucks>('/tracking/my-ward'),
};

export const fileApi = {
  // Uploads a photo from the phone and returns its file name
  async uploadImage(uri: string, mimeType = 'image/jpeg'): Promise<string> {
    const name = uri.split('/').pop() ?? 'photo.jpg';
    const body = new FormData();
    if (uri.startsWith('blob:') || uri.startsWith('data:')) {
      // Web browser (testing only)
      body.append('file', await (await fetch(uri)).blob(), name);
    } else {
      // React Native sends the file straight from its uri
      body.append('file', { uri, name, type: mimeType } as unknown as Blob);
    }
    const response = await api.post<ApiResponse<{ fileName: string }>>('/files', body, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.data.fileName;
  },
};