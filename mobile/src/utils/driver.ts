import { Linking, Platform } from 'react-native';
import type { PickupRequest } from '@/types/pickup';
import { isoDate } from './format';

// Pickups for today, plus older ones that were not collected (overdue)
export function isDueToday(pickup: PickupRequest): boolean {
  return pickup.scheduledDate !== null && pickup.scheduledDate <= isoDate();
}

export function isOverdue(pickup: PickupRequest): boolean {
  return pickup.scheduledDate !== null && pickup.scheduledDate < isoDate();
}

// Opens Google Maps (or Apple Maps on an iPhone without Google Maps) with directions to the place
export function openDirections(latitude: number, longitude: number) {
  const destination = `${latitude},${longitude}`;
  const url =
    Platform.OS === 'ios'
      ? `https://maps.apple.com/?daddr=${destination}&dirflg=d`
      : `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=driving`;
  void Linking.openURL(url);
}

export function callPhone(phone: string) {
  void Linking.openURL(`tel:${phone.replaceAll(' ', '')}`);
}