import { api } from './client';
import type { ApiResponse } from '../types/api';
import type { AppNotification, NotificationPreferences, PreferencesRequest, ReminderRun } from '../types/notification';

export const notificationApi = {
  // Latest 50, newest first
  async getMine(): Promise<AppNotification[]> {
    const response = await api.get<ApiResponse<AppNotification[]>>('/notifications');
    return response.data.data;
  },

  async countUnread(): Promise<number> {
    const response = await api.get<ApiResponse<{ count: number }>>('/notifications/unread-count');
    return response.data.data.count;
  },

  async markRead(id: number): Promise<AppNotification> {
    const response = await api.post<ApiResponse<AppNotification>>(`/notifications/${id}/read`);
    return response.data.data;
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

  // Admin: send tomorrow's collection reminders now
  async runReminders(): Promise<ReminderRun> {
    const response = await api.post<ApiResponse<ReminderRun>>('/notifications/reminders/run');
    return response.data.data;
  },
};