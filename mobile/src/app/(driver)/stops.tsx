import { useState } from 'react';
import { Alert, Linking, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { fileUrl, getErrorMessage } from '@/api/client';
import { driverPickupApi } from '@/api/driverApi';
import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorBox, Loading } from '@/components/States';
import { useApiData } from '@/hooks/useApiData';
import { useReloadOnFocus } from '@/hooks/useReloadOnFocus';
import { colors } from '@/theme';
import type { PickupRequest } from '@/types/pickup';
import { callPhone, isDueToday, isOverdue, openDirections } from '@/utils/driver';
import { formatShortDate } from '@/utils/format';

// Driver: special pickups given to me. "Collected" marks one done (the household gets a notification).
export default function StopsScreen() {
  const { data, loading, refreshing, error, reload, refresh } = useApiData(driverPickupApi.getAssigned, []);
  useReloadOnFocus(reload);

  if (loading) {
    return <Loading />;
  }
  if (error) {
    return <ErrorBox message={error} onRetry={reload} />;
  }

  const today = data.filter(isDueToday);
  const later = data.filter((p) => !isDueToday(p));

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      {data.length === 0 && (
        <EmptyState icon="cube" title="No pickups" message="Special pickups the council gives you will show here." />
      )}
      {today.length > 0 && <Text style={styles.heading}>Today ({today.length})</Text>}
      {today.map((pickup) => (
        <StopCard key={pickup.id} pickup={pickup} onDone={reload} />
      ))}
      {later.length > 0 && <Text style={styles.heading}>Coming up</Text>}
      {later.map((pickup) => (
        <StopCard key={pickup.id} pickup={pickup} onDone={reload} />
      ))}
    </Screen>
  );
}

function StopCard({ pickup, onDone }: Readonly<{ pickup: PickupRequest; onDone: () => void }>) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const dueToday = isDueToday(pickup);

  function confirmCollected() {
    Alert.alert('Collected?', `${pickup.wasteType.name} at ${pickup.addressText}`, [
      { text: 'Not yet', style: 'cancel' },
      {
        text: 'Yes, collected',
        onPress: () => {
          setSaving(true);
          driverPickupApi
            .complete(pickup.id)
            .then(onDone)
            .catch((e: unknown) => {
              Alert.alert('Could not save', getErrorMessage(e));
              setSaving(false);
            });
        },
      },
    ]);
  }

  return (
    <Card>
      <View style={styles.top}>
        <View style={[styles.dot, { backgroundColor: pickup.wasteType.color }]} />
        <Text style={styles.title}>{pickup.wasteType.name}</Text>
        {pickup.scheduledDate && (
          <Text style={[styles.date, isOverdue(pickup) && styles.overdue]}>
            {isOverdue(pickup) ? 'Overdue · ' : ''}
            {formatShortDate(pickup.scheduledDate)}
          </Text>
        )}
      </View>
      <View style={styles.line}>
        <Ionicons name="location-outline" size={16} color={colors.slate500} />
        <Text style={styles.address}>
          {pickup.addressText} · {pickup.wardName}
        </Text>
      </View>
      <Text style={styles.text}>{pickup.description}</Text>
      <View style={styles.line}>
        <Ionicons name="person-outline" size={16} color={colors.slate500} />
        <Text style={styles.muted}>{pickup.requesterName}</Text>
      </View>
      {pickup.staffNote && <Text style={styles.note}>Note: {pickup.staffNote}</Text>}

      <View style={styles.buttons}>
        <AppButton
          title="Directions"
          icon="navigate"
          variant="secondary"
          style={styles.flex}
          onPress={() => openDirections(pickup.latitude, pickup.longitude)}
        />
        {pickup.requesterPhone && (
          <AppButton
            title="Call"
            icon="call"
            variant="secondary"
            style={styles.flex}
            onPress={() => callPhone(pickup.requesterPhone ?? '')}
          />
        )}
      </View>
      {pickup.photoFileName && (
        <AppButton
          title="See the photo"
          icon="image"
          variant="secondary"
          onPress={() => void Linking.openURL(fileUrl(pickup.photoFileName ?? ''))}
        />
      )}
      {dueToday && (
        <View style={styles.buttons}>
          <AppButton
            title="Problem"
            icon="warning"
            variant="danger"
            style={styles.flex}
            onPress={() => router.push({ pathname: '/report-issue', params: { pickupId: String(pickup.id) } })}
          />
          <AppButton title="Collected" icon="checkmark-circle" style={styles.flex} loading={saving} onPress={confirmCollected} />
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 13, fontWeight: '700', color: colors.slate500, textTransform: 'uppercase', marginTop: 4 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  title: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.slate900 },
  date: { fontSize: 13, color: colors.slate500 },
  overdue: { color: colors.red600, fontWeight: '600' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  address: { flex: 1, fontSize: 14, color: colors.slate700 },
  text: { fontSize: 14, color: colors.slate700 },
  muted: { fontSize: 13, color: colors.slate500 },
  note: { fontSize: 13, color: colors.sky600 },
  buttons: { flexDirection: 'row', gap: 8 },
  flex: { flex: 1 },
});