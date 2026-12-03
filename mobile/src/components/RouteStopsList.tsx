import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getErrorMessage } from '@/api/client';
import { routeStopApi } from '@/api/driverApi';
import { useApiData } from '@/hooks/useApiData';
import { colors, radius } from '@/theme';
import type { RouteStop } from '@/types/driver';
import { openDirections } from '@/utils/driver';

interface Props {
  routeId: number;
  inProgress: boolean; // stops can only be marked done while the route is in progress
}

const NO_STOPS: RouteStop[] = [];

function replaceStop(list: RouteStop[], saved: RouteStop): RouteStop[] {
  return list.map((s) => (s.id === saved.id ? saved : s));
}

// Driver: the route's stops in the optimized order. Tap the arrow for directions, the tick when done.
export function RouteStopsList({ routeId, inProgress }: Readonly<Props>) {
  const loadStops = useCallback(() => routeStopApi.getStops(routeId), [routeId]);
  const { data: stops, setData: setStops } = useApiData(loadStops, NO_STOPS);
  const [busyId, setBusyId] = useState<number | null>(null);

  if (stops.length === 0) {
    return null; // the route was planned without stops
  }

  const next = stops.find((s) => !s.completedAt) ?? null;
  const done = stops.filter((s) => s.completedAt).length;

  // Saves the stop as done and puts the saved stop in the list
  async function saveDone(stop: RouteStop) {
    setBusyId(stop.id);
    try {
      const saved = await routeStopApi.complete(routeId, stop.id);
      setStops((list) => replaceStop(list, saved));
    } catch (e) {
      Alert.alert('Could not save', getErrorMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  function markDone(stop: RouteStop) {
    Alert.alert('Done here?', stop.name, [
      { text: 'Not yet', style: 'cancel' },
      { text: 'Yes, done', onPress: () => void saveDone(stop) },
    ]);
  }

  return (
    <View style={styles.box}>
      <View style={styles.header}>
        <Text style={styles.title}>Stops in order</Text>
        <Text style={styles.muted}>
          {done} of {stops.length} done
        </Text>
      </View>
      <View style={styles.bar}>
        <View style={[styles.barFill, { width: `${Math.round((done / stops.length) * 100)}%` }]} />
      </View>

      {stops.map((stop, index) => {
        const isNext = inProgress && next?.id === stop.id;
        return (
          <View key={stop.id} style={[styles.row, isNext && styles.nextRow]}>
            <Text style={styles.number}>{index + 1}</Text>
            <View style={styles.flex}>
              <Text style={[styles.name, stop.completedAt !== null && styles.doneName]} numberOfLines={2}>
                {stop.stopType === 'PICKUP' ? 'Pickup · ' : ''}
                {stop.name}
              </Text>
              <Text style={styles.muted}>{stop.loadKg} kg</Text>
            </View>
            {stop.completedAt ? (
              <Ionicons name="checkmark-circle" size={24} color={colors.brand600} />
            ) : (
              <>
                <Pressable
                  onPress={() => openDirections(stop.latitude, stop.longitude)}
                  style={styles.iconButton}
                  accessibilityLabel={`Directions to ${stop.name}`}
                >
                  <Ionicons name="navigate" size={20} color={colors.sky600} />
                </Pressable>
                {inProgress && (
                  <Pressable
                    onPress={() => markDone(stop)}
                    disabled={busyId === stop.id}
                    style={[styles.iconButton, styles.doneButton]}
                    accessibilityLabel={`Mark ${stop.name} done`}
                  >
                    <Ionicons name="checkmark" size={20} color={colors.white} />
                  </Pressable>
                )}
              </>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 6, marginTop: 4, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.slate100 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '700', color: colors.slate900 },
  muted: { fontSize: 12, color: colors.slate500 },
  bar: { height: 6, borderRadius: 3, backgroundColor: colors.slate100, overflow: 'hidden', marginBottom: 4 },
  barFill: { height: 6, backgroundColor: colors.brand500 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderRadius: radius.md,
    backgroundColor: colors.slate50,
  },
  nextRow: { backgroundColor: colors.brand50, borderWidth: 1, borderColor: colors.brand500 },
  number: { width: 22, textAlign: 'right', fontWeight: '700', color: colors.slate400 },
  flex: { flex: 1 },
  name: { fontSize: 14, color: colors.slate900 },
  doneName: { color: colors.slate400, textDecorationLine: 'line-through' },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  doneButton: { backgroundColor: colors.brand600, borderColor: colors.brand600 },
});