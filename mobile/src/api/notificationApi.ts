import { api } from './client';
import type { ApiResponse } from '@/types/api';
import type { AppNotification, DeviceRequest, NotificationPreferences, PreferencesRequest } from '@/types/notification';

export const notificationApi = {
  async getMine(): Promise<AppNotification[]> {
    const response = await api.get<ApiResponse<AppNotification[]>>('/notifications');
    return response.data.data;
  },

  async countUnread(): Promise<number> {
    const response = await api.get<ApiResponse<{ count: number }>>('/notifications/unread-count');
    return response.data.data.count;
  },

  async markRead(id: number): Promise<void> {
    await api.post(`/notifications/${id}/read`);
  },

  async markAllRead(): Promise<void> {
    await api.post('/notifications/read-all');
  },

  async getPreferences(): Promise<NotificationPreferences> {
    const response = await api.get<ApiResponse<NotificationPreferences>>('/notifications/preferences');
    return response.data.data;
  },

  async updatePreferences(request: PreferencesRequest): Promise<NotificationPreferences> {
    const response = await api.put<ApiResponse<NotificationPreferences>>('/notifications/preferences', request);
    return response.data.data;
  },

  // Push notifications: tell the backend this phone's push token
  async registerDevice(request: DeviceRequest): Promise<void> {
    await api.post('/notifications/devices', request);
  },

  // On logout, so this phone stops getting the user's notifications
  async removeDevice(token: string): Promise<void> {
    await api.post('/notifications/devices/remove', { token });
  },
};