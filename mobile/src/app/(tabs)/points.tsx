import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { pointsApi } from '@/api/pointsApi';
import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { ErrorBox, Loading } from '@/components/States';
import { useApiData } from '@/hooks/useApiData';
import { useReloadOnFocus } from '@/hooks/useReloadOnFocus';
import { colors, radius } from '@/theme';
import type { PointTransaction, PointsSummary, RecyclingCard } from '@/types/recycling';
import { formatDateTime, formatPoints } from '@/utils/format';

interface PointsData {
  card: RecyclingCard | null;
  summary: PointsSummary;
  history: PointTransaction[];
}

const EMPTY: PointsData = { card: null, summary: { balance: 0, pendingPoints: 0, totalEarned: 0 }, history: [] };
const RECENT = 8;

async function loadPoints(): Promise<PointsData> {
  const [card, summary, history] = await Promise.all([pointsApi.getCard(), pointsApi.getSummary(), pointsApi.getHistory()]);
  return { card, summary, history };
}

// Show the QR code at a collection centre to earn points
export default function PointsScreen() {
  const router = useRouter();
  const { data, loading, refreshing, error, reload, refresh } = useApiData(loadPoints, EMPTY);
  useReloadOnFocus(reload);

  if (loading) {
    return <Loading />;
  }
  if (error || !data.card) {
    return <ErrorBox message={error ?? 'Could not load your card'} onRetry={reload} />;
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Card style={styles.qrCard}>
        <Text style={styles.qrTitle}>My recycling card</Text>
        <View style={styles.qrBox} testID="qr-code">
          <QRCode value={data.card.code} size={200} color={colors.slate900} backgroundColor={colors.white} />
        </View>
        <Text style={styles.code}>{data.card.code}</Text>
        <Text style={styles.muted}>Show this at a collection centre when you bring clean recyclables.</Text>
      </Card>

      <View style={styles.balance}>
        <Text style={styles.balanceLabel}>Your balance</Text>
        <Text style={styles.balanceValue} testID="points-balance">
          {formatPoints(data.summary.balance)} <Text style={styles.balanceUnit}>points</Text>
        </Text>
        <Text style={styles.balanceNote}>{formatPoints(data.summary.totalEarned)} points earned so far</Text>
        {data.summary.pendingPoints > 0 && (
          <Text style={styles.balanceNote}>{formatPoints(data.summary.pendingPoints)} points are being checked</Text>
        )}
      </View>

      <View style={styles.row}>
        <AppButton title="Rewards" icon="gift" style={styles.flex} onPress={() => router.push('/rewards')} />
        <AppButton title="Receipts" icon="receipt" variant="secondary" style={styles.flex} onPress={() => router.push('/receipts')} />
      </View>

      <Card>
        <Text style={styles.sectionTitle}>Recent activity</Text>
        {data.history.length === 0 && <Text style={styles.muted}>No points yet. Recycle to earn your first points!</Text>}
        {data.history.slice(0, RECENT).map((item) => (
          <View key={item.id} style={styles.historyRow}>
            <View style={styles.flex}>
              <Text style={styles.historyText}>{item.description}</Text>
              <Text style={styles.muted}>{formatDateTime(item.createdAt)}</Text>
            </View>
            <Text style={[styles.points, item.points < 0 && styles.spent]}>
              {item.points > 0 ? '+' : ''}
              {formatPoints(item.points)}
            </Text>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  qrCard: { alignItems: 'center' },
  qrTitle: { fontSize: 16, fontWeight: '600', color: colors.slate900 },
  qrBox: { padding: 12, backgroundColor: colors.white, borderRadius: radius.md },
  code: { fontSize: 18, fontWeight: '700', letterSpacing: 2, color: colors.slate900 },
  muted: { fontSize: 13, color: colors.slate500, textAlign: 'left' },
  balance: { backgroundColor: colors.brand700, borderRadius: radius.lg, padding: 20, gap: 4 },
  balanceLabel: { color: colors.brand100, fontSize: 14, fontWeight: '600' },
  balanceValue: { color: colors.white, fontSize: 36, fontWeight: '700' },
  balanceUnit: { fontSize: 16, color: colors.brand100 },
  balanceNote: { color: colors.brand50, fontSize: 13 },
  row: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: colors.slate900 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  historyText: { fontSize: 14, color: colors.slate900 },
  points: { fontSize: 15, fontWeight: '700', color: colors.brand700 },
  spent: { color: colors.red600 },
});