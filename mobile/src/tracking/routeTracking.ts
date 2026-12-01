import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import axios from 'axios';
import { getErrorMessage } from '@/api/client';
import { locationApi } from '@/api/driverApi';
import { tokenStorage } from '@/auth/tokenStorage';
import { colors } from '@/theme';

// Sends the truck's GPS position to the backend while the driver's route is in progress.
//
// Two ways:
// - "background": the installed app (development or release build) keeps sending even when
//   the phone is locked or another app is open. Android shows a "Route in progress" notification.
// - "foreground": Expo Go and the web browser can only send while the app is open on the screen.

export type TrackingMode = 'off' | 'background' | 'foreground';

export interface TrackingStatus {
  mode: TrackingMode;
  latitude: number | null;
  longitude: number | null;
  lastSentAt: number | null;
  sentCount: number;
  error: string | null;
}

const TASK_NAME = 'ecocycle-route-location';
// At most one point every 10 seconds (saves battery and mobile data)
const SEND_EVERY_MS = 10_000;

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export function canTrackInBackground(): boolean {
  return Platform.OS !== 'web' && !isExpoGo;
}

// ---------- Status for the screen ----------

const OFF: TrackingStatus = { mode: 'off', latitude: null, longitude: null, lastSentAt: null, sentCount: 0, error: null };
let status: TrackingStatus = OFF;
const listeners = new Set<() => void>();

function setStatus(change: Partial<TrackingStatus>) {
  status = { ...status, ...change };
  listeners.forEach((listener) => listener());
}

export const trackingStore = {
  get: () => status,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

// ---------- Sending one point ----------

let lastSent = 0;
let sending = false;

async function send(location: Location.LocationObject): Promise<void> {
  const { latitude, longitude, speed, heading } = location.coords;
  setStatus({ latitude, longitude });

  const now = Date.now();
  if (sending || now - lastSent < SEND_EVERY_MS) {
    return;
  }
  sending = true;
  lastSent = now;
  try {
    // In the background the app may have been started without the login screen: read the saved tokens
    if (!tokenStorage.getAccessToken()) {
      await tokenStorage.load();
    }
    await locationApi.send({
      latitude: Number(latitude.toFixed(6)),
      longitude: Number(longitude.toFixed(6)),
      // speed is metres per second; -1 or null = not known
      speedKmh: speed === null || speed < 0 ? null : Math.round(speed * 3.6 * 10) / 10,
      heading: heading === null || heading < 0 || Number.isNaN(heading) ? null : heading,
    });
    setStatus({ lastSentAt: now, sentCount: status.sentCount + 1, error: null });
  } catch (error) {
    // 400 = the route is not in progress any more (e.g. finished on the website): stop sending
    if (axios.isAxiosError(error) && error.response?.status === 400) {
      await stopTracking();
    }
    setStatus({ error: getErrorMessage(error) });
  } finally {
    sending = false;
  }
}

// ---------- Background task ----------

// Must be defined when the app loads (this file is imported by the root layout),
// because Android can start the app in the background just to run it.
TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TASK_NAME, async ({ data, error }) => {
  if (error) {
    setStatus({ error: error.message });
    return;
  }
  const latest = data?.locations?.at(-1);
  if (latest) {
    await send(latest);
  }
});

// ---------- Start and stop ----------

let watcher: Location.LocationSubscription | null = null;

async function startBackground(): Promise<boolean> {
  const background = await Location.requestBackgroundPermissionsAsync();
  if (!background.granted) {
    return false;
  }
  if (!(await Location.hasStartedLocationUpdatesAsync(TASK_NAME))) {
    await Location.startLocationUpdatesAsync(TASK_NAME, {
      accuracy: Location.Accuracy.High,
      timeInterval: SEND_EVERY_MS,
      distanceInterval: 15,
      activityType: Location.ActivityType.AutomotiveNavigation,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: 'Route in progress',
        notificationBody: 'EcoCycle LK is sharing the truck location with the council.',
        notificationColor: colors.brand600,
      },
    });
  }
  return true;
}

async function startForeground(): Promise<void> {
  watcher ??= await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 10 },
    (location) => void send(location),
  );
}

// Safe to call many times: does nothing when it is already running
export async function startTracking(): Promise<void> {
  if (status.mode !== 'off') {
    return;
  }
  try {
    const foreground = await Location.requestForegroundPermissionsAsync();
    if (!foreground.granted) {
      setStatus({ error: 'Allow location access so the council can see the truck.' });
      return;
    }
    if (canTrackInBackground() && (await startBackground())) {
      setStatus({ mode: 'background', error: null });
      return;
    }
    await startForeground();
    setStatus({ mode: 'foreground', error: null });
  } catch (error) {
    setStatus({ error: getErrorMessage(error) });
  }
}

// When the route is finished, and on logout
export async function stopTracking(): Promise<void> {
  watcher?.remove();
  watcher = null;
  try {
    if (canTrackInBackground() && (await Location.hasStartedLocationUpdatesAsync(TASK_NAME))) {
      await Location.stopLocationUpdatesAsync(TASK_NAME);
    }
  } catch {
    // Nothing was running
  }
  lastSent = 0;
  status = OFF;
  listeners.forEach((listener) => listener());
}