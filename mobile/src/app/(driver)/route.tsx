import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { getErrorMessage } from '@/api/client';
import { driverPickupApi, routeApi } from '@/api/driverApi';
import { AppButton } from '@/components/AppButton';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { LeafletMap, type MapMarker } from '@/components/LeafletMap';
import { RouteStopsList } from '@/components/RouteStopsList';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorBox, Loading } from '@/components/States';
import { useApiData } from '@/hooks/useApiData';
import { useReloadOnFocus } from '@/hooks/useReloadOnFocus';
import { useTick } from '@/hooks/useTick';
import { colors, radius } from '@/theme';
import { startTracking, stopTracking, type TrackingStatus } from '@/tracking/routeTracking';
import { useTrackingStatus } from '@/tracking/useTrackingStatus';
import type { CollectionRoute } from '@/types/driver';
import type { PickupRequest } from '@/types/pickup';
import { isDueToday } from '@/utils/driver';
import { formatShortDate, isoDate } from '@/utils/format';
import { ROUTE_STATUS } from '@/utils/labels';

interface RouteData {
  routes: CollectionRoute[];
  pickups: PickupRequest[];
}

const EMPTY: RouteData = { routes: [], pickups: [] };

async function loadRouteData(): Promise<RouteData> {
  const [routes, pickups] = await Promise.all([routeApi.getMyToday(), driverPickupApi.getAssigned()]);
  return { routes, pickups: pickups.filter(isDueToday) };
}

// Driver: today's route. While it is in progress, the phone sends the truck's location.
export default function RouteScreen() {
  const router = useRouter();
  const { data, loading, refreshing, error, reload, refresh } = useApiData(loadRouteData, EMPTY);
  useReloadOnFocus(reload);
  const tracking = useTrackingStatus();
  const [busyId, setBusyId] = useState<number | null>(null);

  const activeRoute = data.routes.find((r) => r.status === 'IN_PROGRESS') ?? null;
  const activeId = activeRoute?.id ?? null;

  // Share the location while a route is in progress, stop when there is none.
  // Not stopped when this screen closes: it keeps going in the background.
  useEffect(() => {
    if (loading || error) {
      return;
    }
    if (activeId === null) {
      void stopTracking();
    } else {
      void startTracking();
    }
  }, [activeId, loading, error]);

  const change = useCallback(
    async (route: CollectionRoute, action: 'start' | 'finish') => {
      setBusyId(route.id);
      try {
        if (action === 'start') {
          await routeApi.start(route.id);
        } else {
          await routeApi.finish(route.id);
        }
        reload();
      } catch (e) {
        Alert.alert(action === 'start' ? 'Could not start' : 'Could not finish', getErrorMessage(e));
      } finally {
        setBusyId(null);
      }
    },
    [reload],
  );

  function confirmFinish(route: CollectionRoute) {
    Alert.alert('Finish this route?', `${route.wardName}. Location sharing will stop.`, [
      { text: 'Not yet', style: 'cancel' },
      { text: 'Finish route', onPress: () => void change(route, 'finish') },
    ]);
  }

  if (loading) {
    return <Loading />;
  }
  if (error) {
    return <ErrorBox message={error} onRetry={reload} />;
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      {activeRoute && <SharingCard tracking={tracking} pickups={data.pickups} />}

      {data.routes.length === 0 && (
        <EmptyState icon="navigate" title="No route today" message="The council officer has not given you a route for today." />
      )}

      {data.routes.map((route) => (
        <Card key={route.id}>
          <View style={styles.top}>
            <Ionicons name="location" size={18} color={colors.brand600} />
            <Text style={styles.ward}>{route.wardName}</Text>
            <Badge style={ROUTE_STATUS[route.status]} />
          </View>
          <Text style={styles.muted}>{route.councilName}</Text>
          <View style={styles.truckRow}>
            <Ionicons name="bus" size={16} color={colors.slate400} />
            <Text style={styles.truck}>{route.registrationNumber}</Text>
          </View>
          {route.routeDate !== isoDate() && route.status === 'IN_PROGRESS' && (
            <Text style={styles.warning}>Started on {formatShortDate(route.routeDate)}. Finish it to start today's route.</Text>
          )}
          {route.status === 'PLANNED' && (
            <AppButton
              title="Start route"
              icon="play"
              loading={busyId === route.id}
              disabled={activeRoute !== null}
              onPress={() => void change(route, 'start')}
            />
          )}
          {route.status === 'IN_PROGRESS' && (
            <View style={styles.buttons}>
              <AppButton
                title="Problem"
                icon="warning"
                variant="secondary"
                style={styles.flex}
                onPress={() => router.push({ pathname: '/report-issue', params: { routeId: String(route.id) } })}
              />
              <AppButton
                title="Finish"
                icon="stop-circle"
                variant="danger"
                style={styles.flex}
                loading={busyId === route.id}
                onPress={() => confirmFinish(route)}
              />
            </View>
          )}
          {/* Step 16: the optimized stop order, when the route came from a route plan */}
          {route.status !== 'COMPLETED' && <RouteStopsList routeId={route.id} inProgress={route.status === 'IN_PROGRESS'} />}
        </Card>
      ))}

      {data.pickups.length > 0 && (
        <AppButton
          title={`${data.pickups.length} special pickup${data.pickups.length === 1 ? '' : 's'} today`}
          icon="cube"
          variant="secondary"
          onPress={() => router.navigate('/stops')}
        />
      )}
    </Screen>
  );
}

// Blue card: is the location being sent, and the map with the truck and today's pickups
function SharingCard({ tracking, pickups }: Readonly<{ tracking: TrackingStatus; pickups: PickupRequest[] }>) {
  useTick(5000);
  const secondsAgo = tracking.lastSentAt === null ? null : Math.round((Date.now() - tracking.lastSentAt) / 1000);
  const pointsText = tracking.sentCount === 1 ? '1 point' : `${tracking.sentCount} points`;
  const sentText = secondsAgo === null ? 'Waiting for GPS...' : `Last sent ${secondsAgo} s ago · ${pointsText}`;

  const markers: MapMarker[] = pickups.map((p) => ({
    id: `pickup-${p.id}`,
    latitude: p.latitude,
    longitude: p.longitude,
    label: p.wasteType.name,
    kind: 'pin',
  }));
  if (tracking.latitude !== null && tracking.longitude !== null) {
    markers.push({ id: 'me', latitude: tracking.latitude, longitude: tracking.longitude, label: 'You', kind: 'truck' });
  }

  return (
    <View style={styles.sharing}>
      <View style={styles.top}>
        <View style={styles.liveIcon}>
          <Ionicons name="radio" size={20} color={colors.sky600} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.sharingTitle}>Sharing your location</Text>
          <Text style={styles.muted}>{sentText}</Text>
        </View>
      </View>
      {tracking.error && <Text style={styles.error}>{tracking.error}</Text>}
      {markers.length > 0 && <LeafletMap markers={markers} height={220} />}
      <Text style={styles.hint}>
        {tracking.mode === 'background'
          ? 'It keeps sending when the phone is locked. Finish the route to stop.'
          : 'Keep this app open while you drive (sending in the background needs the installed app).'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ward: { flex: 1, fontSize: 17, fontWeight: '700', color: colors.slate900 },
  muted: { fontSize: 13, color: colors.slate500 },
  truckRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  truck: { fontSize: 14, fontWeight: '600', color: colors.slate700, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  warning: { fontSize: 13, color: colors.amber600 },
  buttons: { flexDirection: 'row', gap: 8 },
  flex: { flex: 1 },
  sharing: {
    gap: 10,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#bae6fd',
    backgroundColor: colors.sky50,
  },
  liveIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  sharingTitle: { fontSize: 15, fontWeight: '700', color: colors.slate900 },
  error: { fontSize: 13, color: colors.amber600, backgroundColor: colors.amber50, padding: 8, borderRadius: radius.sm },
  hint: { fontSize: 12, color: colors.slate500 },
});