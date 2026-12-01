import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';
import type { ComplaintCategory, ComplaintStatus } from '@/types/complaint';
import type { NotificationType } from '@/types/notification';
import type { PickupStatus } from '@/types/pickup';
import type { DropOffStatus } from '@/types/recycling';
import type { RouteStatus } from '@/types/tracking';
import type { RouteIssueStatus, RouteIssueType } from '@/types/driver';
import { colors } from '@/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

// Text and colours for a small status badge
export interface BadgeStyle {
  label: string;
  color: string;
  background: string;
}

const GREEN = { color: colors.brand700, background: colors.brand50 };
const AMBER = { color: colors.amber600, background: colors.amber50 };
const BLUE = { color: colors.sky600, background: colors.sky50 };
const RED = { color: colors.red600, background: colors.red50 };
const GREY = { color: colors.slate500, background: colors.slate100 };

export const PICKUP_STATUS: Record<PickupStatus, BadgeStyle> = {
  PENDING: { label: 'Pending', ...AMBER },
  APPROVED: { label: 'Approved', ...BLUE },
  ASSIGNED: { label: 'Driver assigned', ...BLUE },
  COMPLETED: { label: 'Completed', ...GREEN },
  REJECTED: { label: 'Rejected', ...RED },
  CANCELLED: { label: 'Cancelled', ...GREY },
};

export const COMPLAINT_STATUS: Record<ComplaintStatus, BadgeStyle> = {
  OPEN: { label: 'Open', ...AMBER },
  ASSIGNED: { label: 'Assigned', ...BLUE },
  IN_PROGRESS: { label: 'In progress', ...BLUE },
  RESOLVED: { label: 'Resolved', ...GREEN },
  REJECTED: { label: 'Closed', ...GREY },
};

export const DROP_OFF_STATUS: Record<DropOffStatus, BadgeStyle> = {
  CREDITED: { label: 'Points added', ...GREEN },
  PENDING_REVIEW: { label: 'Being checked', ...AMBER },
  REJECTED: { label: 'Not approved', ...RED },
};

export const ROUTE_STATUS: Record<RouteStatus, BadgeStyle> = {
  PLANNED: { label: 'Planned', ...GREY },
  IN_PROGRESS: { label: 'In progress', ...BLUE },
  COMPLETED: { label: 'Finished', ...GREEN },
};

export const ISSUE_STATUS: Record<RouteIssueStatus, BadgeStyle> = {
  OPEN: { label: 'Waiting for the council', ...AMBER },
  RESOLVED: { label: 'Resolved', ...GREEN },
};

export const ISSUE_TYPES: { value: RouteIssueType; label: string; icon: IconName }[] = [
  { value: 'TRUCK_BREAKDOWN', label: 'Truck breakdown', icon: 'construct' },
  { value: 'ROAD_BLOCKED', label: 'Road blocked', icon: 'remove-circle' },
  { value: 'NO_ACCESS', label: 'Cannot reach the place', icon: 'lock-closed' },
  { value: 'BIN_OVERFLOWING', label: 'Too much waste', icon: 'trash' },
  { value: 'WRONG_WASTE', label: 'Wrong or mixed waste', icon: 'git-merge' },
  { value: 'ILLEGAL_DUMPING', label: 'Illegal dumping', icon: 'warning' },
  { value: 'OTHER', label: 'Other', icon: 'ellipsis-horizontal-circle' },
];

export function issueTypeLabel(type: RouteIssueType): string {
  return ISSUE_TYPES.find((t) => t.value === type)?.label ?? type;
}

export const COMPLAINT_CATEGORY_LABELS: Record<ComplaintCategory, string> = {
  MISSED_PICKUP: 'Missed pickup',
  OVERFLOWING_BIN: 'Overflowing bin',
  BURNING_WASTE: 'Burning waste',
  ILLEGAL_DUMPING: 'Illegal dumping',
  DAMAGED_BIN: 'Damaged bin',
  STAFF_BEHAVIOUR: 'Staff behaviour',
  OTHER: 'Other',
};

// In the order shown on the complaint form
export const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  'MISSED_PICKUP',
  'ILLEGAL_DUMPING',
  'OVERFLOWING_BIN',
  'BURNING_WASTE',
  'DAMAGED_BIN',
  'STAFF_BEHAVIOUR',
  'OTHER',
];

export const NOTIFICATION_ICONS: Record<NotificationType, { icon: IconName; color: string; background: string }> = {
  COLLECTION_REMINDER: { icon: 'calendar', ...GREEN },
  SCHEDULE_CHANGE: { icon: 'calendar-clear', ...AMBER },
  PICKUP_UPDATE: { icon: 'bus', ...BLUE },
  COMPLAINT_UPDATE: { icon: 'alert-circle', ...RED },
  POINTS: { icon: 'star', color: colors.violet600, background: colors.violet50 },
  NEW_TASK: { icon: 'clipboard', ...GREY },
};

// Notification links are web pages ("/my-requests"). These are the matching app screens.
const APP_SCREENS: Record<string, string> = {
  '/my-schedule': '/schedule',
  '/my-requests': '/requests',
  '/my-complaints': '/complaints',
  '/my-points': '/points',
  // Driver
  '/my-route': '/route',
  '/my-pickups': '/stops',
  '/my-issues': '/issues',
};

export function appScreenFor(link: string | null): string | null {
  return link ? (APP_SCREENS[link] ?? null) : null;
}