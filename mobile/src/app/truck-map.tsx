import { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { trackingApi } from '@/api/householdApi';
import { Card } from '@/components/Card';
import { LeafletMap, type MapMarker } from '@/components/LeafletMap';
import { Screen } from '@/components/Screen';
import { ErrorBox, Loading } from '@/components/States';
import { useApiData } from '@/hooks/useApiData';
import { useLiveTopic } from '@/hooks/useLiveTopic';
import { colors } from '@/theme';
import type { TruckEta, TruckPosition, WardTrucks } from '@/types/tracking';
import { distanceKm, etaMinutes, formatEta } from '@/utils/format';

function withEta(truck: TruckPosition, home: WardTrucks): TruckEta {
  if (truck.latitude === null || truck.longitude === null) {
    return { truck, distanceKm: null, etaMinutes: null };
  }
  const km = distanceKm(truck.latitude, truck.longitude, home.homeLatitude, home.homeLongitude);
  return { truck, distanceKm: Math.round(km * 100) / 100, etaMinutes: etaMinutes(km) };
}

// Live map of the trucks collecting in my ward, and when they reach my home
export default function TruckMapScreen() {
  const { data, setData, loading, refreshing, error, reload, refresh } = useApiData<WardTrucks | null>(
    trackingApi.getMyWard,
    null,
  );

  // A truck in my ward sent a new GPS point
  const onPosition = useCallback(
    (position: TruckPosition) => {
      setData((current) => {
        if (!current) {
          return current;
        }
        const others = current.trucks.filter((t) => t.truck.truckId !== position.truckId);
        const trucks = position.routeStatus === 'IN_PROGRESS' ? [...others, withEta(position, current)] : others;
        trucks.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
        return { ...current, trucks };
      });
    },
    [setData],
  );
  const live = useLiveTopic(data ? `/topic/wards/${data.wardId}` : null, onPosition);

  if (loading) {
    return <Loading />;
  }
  if (error || !data) {
    return <ErrorBox message={error ?? 'Could not load the trucks'} onRetry={reload} />;
  }

  const markers: MapMarker[] = [
    { id: 'home', latitude: data.homeLatitude, longitude: data.homeLongitude, label: 'Home', kind: 'home' },
  ];
  for (const { truck } of data.trucks) {
    if (truck.latitude !== null && truck.longitude !== null) {
      markers.push({
        id: `truck-${truck.truckId}`,
        latitude: truck.latitude,
        longitude: truck.longitude,
        label: truck.registrationNumber,
        kind: 'truck',
      });
    }
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <View style={styles.liveRow}>
        <View style={[styles.liveDot, live ? styles.on : styles.off]} />
        <Text style={styles.muted}>{live ? 'Live updates on' : 'Connecting...'}</Text>
        <Text style={[styles.muted, styles.ward]}>{data.wardName}</Text>
      </View>

      <LeafletMap markers={markers} height={320} />

      {data.trucks.length === 0 && (
        <Card>
          <Text style={styles.title}>No truck on the road</Text>
          <Text style={styles.muted}>When a truck starts collecting in your ward, it shows up here.</Text>
        </Card>
      )}
      {data.trucks.map(({ truck, etaMinutes: eta, distanceKm: km }) => (
        <Card key={truck.truckId}>
          <View style={styles.truckRow}>
            <Ionicons name="bus" size={24} color={colors.sky600} />
            <View style={styles.flex}>
              <Text style={styles.title}>{truck.registrationNumber}</Text>
              <Text style={styles.muted}>{truck.driverName ? `Driver ${truck.driverName}` : 'On the road'}</Text>
            </View>
            <View style={styles.eta}>
              <Text style={styles.etaText}>{eta === null ? 'No GPS yet' : formatEta(eta)}</Text>
              {km !== null && <Text style={styles.muted}>{km} km away</Text>}
            </View>
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  on: { backgroundColor: colors.brand500 },
  off: { backgroundColor: colors.slate300 },
  ward: { marginLeft: 'auto' },
  truckRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  title: { fontSize: 16, fontWeight: '600', color: colors.slate900 },
  muted: { fontSize: 13, color: colors.slate500 },
  eta: { alignItems: 'flex-end' },
  etaText: { fontSize: 14, fontWeight: '700', color: colors.sky600 },
});