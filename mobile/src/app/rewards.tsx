import { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { getErrorMessage } from '@/api/client';
import { pointsApi } from '@/api/pointsApi';
import { AppButton } from '@/components/AppButton';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorBox, Loading } from '@/components/States';
import { useApiData } from '@/hooks/useApiData';
import { colors } from '@/theme';
import type { PointsSummary, Redemption, Reward } from '@/types/recycling';
import { formatDateTime, formatPoints } from '@/utils/format';

interface RewardsData {
  summary: PointsSummary;
  rewards: Reward[];
  vouchers: Redemption[];
}

async function loadRewards(): Promise<RewardsData> {
  const [summary, rewards, vouchers] = await Promise.all([
    pointsApi.getSummary(),
    pointsApi.getRewards(),
    pointsApi.getVouchers(),
  ]);
  return { summary, rewards: rewards.filter((r) => r.active), vouchers };
}

const NOTHING: RewardsData | null = null;

// Swap points for rewards, and see the vouchers I already got
export default function RewardsScreen() {
  const { data, loading, refreshing, error, reload, refresh } = useApiData(loadRewards, NOTHING);
  const [redeemingId, setRedeemingId] = useState<number | null>(null);

  const redeem = useCallback(
    async (reward: Reward) => {
      setRedeemingId(reward.id);
      try {
        const voucher = await pointsApi.redeem(reward.id);
        Alert.alert(
          'Reward redeemed',
          `Your voucher code is ${voucher.voucherCode}. Show it at the collection centre to get your reward.`,
        );
        await refresh();
      } catch (e) {
        Alert.alert('Could not redeem', getErrorMessage(e));
      } finally {
        setRedeemingId(null);
      }
    },
    [refresh],
  );

  function confirm(reward: Reward) {
    Alert.alert('Redeem this reward?', `${reward.name} for ${formatPoints(reward.pointsCost)} points.`, [
      { text: 'No', style: 'cancel' },
      { text: 'Redeem', onPress: () => void redeem(reward) },
    ]);
  }

  if (loading) {
    return <Loading />;
  }
  if (error || !data) {
    return <ErrorBox message={error ?? 'Could not load rewards'} onRetry={reload} />;
  }

  const balance = data.summary.balance;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Card style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>You have</Text>
        <Text style={styles.balance}>{formatPoints(balance)} points</Text>
      </Card>

      <Text style={styles.section}>Rewards</Text>
      {data.rewards.length === 0 && (
        <EmptyState icon="gift" title="No rewards yet" message="Your council has not added any rewards yet." />
      )}
      {data.rewards.map((reward) => {
        const soldOut = reward.stock !== null && reward.stock <= 0;
        const short = reward.pointsCost - balance;
        return (
          <Card key={reward.id}>
            <View style={styles.row}>
              <Text style={styles.title}>{reward.name}</Text>
              <Text style={styles.cost}>{formatPoints(reward.pointsCost)} pts</Text>
            </View>
            {reward.description && <Text style={styles.muted}>{reward.description}</Text>}
            {reward.stock !== null && !soldOut && <Text style={styles.muted}>{reward.stock} left</Text>}
            <AppButton
              title={soldOut ? 'Sold out' : short > 0 ? `${formatPoints(short)} more points needed` : 'Redeem'}
              icon="gift"
              variant={short > 0 || soldOut ? 'secondary' : 'primary'}
              disabled={soldOut || short > 0 || redeemingId !== null}
              loading={redeemingId === reward.id}
              onPress={() => confirm(reward)}
            />
          </Card>
        );
      })}

      <Text style={styles.section}>My vouchers</Text>
      {data.vouchers.length === 0 && <Text style={styles.muted}>Vouchers you redeem show here.</Text>}
      {data.vouchers.map((voucher) => (
        <Card key={voucher.id}>
          <View style={styles.row}>
            <Text style={styles.title}>{voucher.rewardName}</Text>
            <Badge
              style={
                voucher.status === 'ISSUED'
                  ? { label: 'Ready to collect', background: colors.brand100, color: colors.brand800 }
                  : { label: 'Collected', background: colors.slate100, color: colors.slate600 }
              }
            />
          </View>
          <Text style={styles.code} selectable>
            {voucher.voucherCode}
          </Text>
          <Text style={styles.muted}>
            {formatPoints(voucher.points)} points · {formatDateTime(voucher.createdAt)}
          </Text>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  balanceCard: { backgroundColor: colors.brand600, borderColor: colors.brand600 },
  balanceLabel: { color: colors.brand100, fontSize: 14 },
  balance: { color: colors.white, fontSize: 28, fontWeight: '700' },
  section: { fontSize: 18, fontWeight: '700', color: colors.slate900, marginTop: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.slate900 },
  cost: { fontSize: 15, fontWeight: '700', color: colors.brand700 },
  muted: { fontSize: 13, color: colors.slate500 },
  code: { fontSize: 20, fontWeight: '700', letterSpacing: 2, color: colors.slate900, fontFamily: 'monospace' },
});