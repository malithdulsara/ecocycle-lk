import { StyleSheet, Text, View } from 'react-native';
import { pointsApi } from '@/api/pointsApi';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorBox, Loading } from '@/components/States';
import { useApiData } from '@/hooks/useApiData';
import { colors } from '@/theme';
import { formatDateTime, formatKg, formatPoints } from '@/utils/format';
import { DROP_OFF_STATUS } from '@/utils/labels';

// Receipts from the collection centres where I dropped off recyclables
export default function ReceiptsScreen() {
  const { data, loading, refreshing, error, reload, refresh } = useApiData(pointsApi.getReceipts, []);

  if (loading) {
    return <Loading />;
  }
  if (error) {
    return <ErrorBox message={error} onRetry={reload} />;
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      {data.length === 0 && (
        <EmptyState
          icon="receipt"
          title="No receipts yet"
          message="Take your recyclables to a collection centre and show your QR code to earn points."
        />
      )}
      {data.map((receipt) => (
        <Card key={receipt.id}>
          <View style={styles.row}>
            <View style={styles.flex}>
              <Text style={styles.title}>{receipt.centreName}</Text>
              <Text style={styles.muted}>
                {receipt.receiptNumber} · {formatDateTime(receipt.createdAt)}
              </Text>
            </View>
            <Badge style={DROP_OFF_STATUS[receipt.status]} />
          </View>

          <View style={styles.items}>
            {receipt.items.map((item) => (
              <View key={item.wasteTypeId} style={styles.itemRow}>
                <View style={[styles.dot, { backgroundColor: item.color }]} />
                <Text style={styles.itemName}>
                  {item.wasteTypeName} · {formatKg(item.weightKg)}
                  {item.campaignName ? ` (${item.campaignName} x${item.multiplier})` : ''}
                </Text>
                <Text style={styles.itemPoints}>{formatPoints(item.points)}</Text>
              </View>
            ))}
          </View>

          <View style={styles.totalRow}>
            <Text style={styles.total}>Total {formatKg(receipt.totalWeightKg)}</Text>
            <Text style={styles.total}>{formatPoints(receipt.totalPoints)} points</Text>
          </View>
          {receipt.reviewNote && <Text style={styles.note}>{receipt.reviewNote}</Text>}
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  flex: { flex: 1, gap: 2 },
  title: { fontSize: 16, fontWeight: '600', color: colors.slate900 },
  muted: { fontSize: 13, color: colors.slate500 },
  items: { gap: 6, borderTopWidth: 1, borderTopColor: colors.slate100, paddingTop: 10 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  itemName: { flex: 1, fontSize: 14, color: colors.slate700 },
  itemPoints: { fontSize: 14, fontWeight: '600', color: colors.brand700 },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
    paddingTop: 10,
  },
  total: { fontSize: 15, fontWeight: '700', color: colors.slate900 },
  note: { fontSize: 13, color: colors.slate600, fontStyle: 'italic' },
});