import { useSyncExternalStore } from 'react';
import { trackingStore, type TrackingStatus } from './routeTracking';

// The screen re-renders every time a GPS point is sent
export function useTrackingStatus(): TrackingStatus {
  return useSyncExternalStore(trackingStore.subscribe, trackingStore.get, trackingStore.get);
}