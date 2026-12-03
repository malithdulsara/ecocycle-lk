import type { RoutePlan } from '../types/routing';

// One colour per truck on the map (the 6th truck uses the 1st colour again)
export const TRUCK_COLORS = ['#059669', '#2563eb', '#d97706', '#9333ea', '#dc2626', '#0891b2'];

export function truckColor(index: number): string {
  return TRUCK_COLORS[index % TRUCK_COLORS.length];
}

// 135 -> "2 h 15 min"
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) {
    return `${rest} min`;
  }
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

// How much shorter the optimized routes are than the stops in list order (0 when not shorter)
export function savingPercent(plan: RoutePlan): number {
  if (plan.baselineDistanceKm <= 0 || plan.totalDistanceKm >= plan.baselineDistanceKm) {
    return 0;
  }
  return Math.round(((plan.baselineDistanceKm - plan.totalDistanceKm) / plan.baselineDistanceKm) * 100);
}

// Google Maps turn-by-turn directions to a place (opens the app on a phone)
export function directionsUrl(latitude: number, longitude: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=driving`;
}