import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { getErrorMessage } from '@/api/client';
import { pickupApi } from '@/api/householdApi';
import { AppButton } from '@/components/AppButton';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorBox, Loading } from '@/components/States';
import { useApiData } from '@/hooks/useApiData';
import { useReloadOnFocus } from '@/hooks/useReloadOnFocus';
import { colors } from '@/theme';
import type { PickupRequest } from '@/types/pickup';
import { formatShortDate } from '@/utils/format';
import { PICKUP_STATUS } from '@/utils/labels';

// My special / bulk pickup requests
export default function RequestsScreen() {
  const router = useRouter();
  const { data, loading, refreshing, error, reload, refresh } = useApiData(pickupApi.getMine, []);
  useReloadOnFocus(reload);

  function confirmCancel(request: PickupRequest) {
    Alert.alert('Cancel this request?', `${request.wasteType.name} pickup`, [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Cancel request',
        style: 'destructive',
        onPress: () => {
          pickupApi
            .cancel(request.id)
            .then(reload)
            .catch((e: unknown) => Alert.alert('Could not cancel', getErrorMessage(e)));
        },
      },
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
      <AppButton title="New pickup request" icon="add" onPress={() => router.push('/new-pickup')} />
      {data.length === 0 && (
        <EmptyState
          icon="bus"
          title="No requests yet"
          message="Ask for a special pickup for bulky items, garden waste or e-waste."
        />
      )}
      {data.map((request) => (
        <Card key={request.id}>
          <View style={styles.top}>
            <View style={[styles.dot, { backgroundColor: request.wasteType.color }]} />
            <Text style={styles.title}>{request.wasteType.name}</Text>
            <Badge style={PICKUP_STATUS[request.status]} />
          </View>
          <Text style={styles.text}>{request.description}</Text>
          <Text style={styles.muted}>
            {request.scheduledDate
              ? `Collection on ${formatShortDate(request.scheduledDate)}`
              : `Preferred date ${formatShortDate(request.preferredDate)}`}
            {request.driverName ? ` · Driver ${request.driverName}` : ''}
          </Text>
          {request.rejectionReason && <Text style={styles.reason}>Reason: {request.rejectionReason}</Text>}
          {request.staffNote && <Text style={styles.muted}>Note: {request.staffNote}</Text>}
          {(request.status === 'PENDING' || request.status === 'APPROVED') && (
            <AppButton title="Cancel request" variant="danger" onPress={() => confirmCancel(request)} />
          )}
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  title: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.slate900 },
  text: { fontSize: 14, color: colors.slate700 },
  muted: { fontSize: 13, color: colors.slate500 },
  reason: { fontSize: 13, color: colors.red600 },
});