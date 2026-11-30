export type NotificationType =
  | 'COLLECTION_REMINDER'
  | 'SCHEDULE_CHANGE'
  | 'PICKUP_UPDATE'
  | 'COMPLAINT_UPDATE'
  | 'POINTS'
  | 'NEW_TASK';

// "AppNotification" so it does not clash with the browser's own Notification
export interface AppNotification {
  id: number;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null; // page to open, e.g. "/my-requests"
  read: boolean;
  createdAt: string;
}

export interface NotificationPreferences {
  emailEnabled: boolean;
  smsEnabled: boolean;
  collectionReminders: boolean;
  email: string;
  phone: string | null; // null = SMS cannot be sent
}

export type PreferencesRequest = Pick<NotificationPreferences, 'emailEnabled' | 'smsEnabled' | 'collectionReminders'>;

// A phone that gets push notifications
export interface DeviceRequest {
  token: string; // "ExponentPushToken[...]"
  platform: 'android' | 'ios';
}