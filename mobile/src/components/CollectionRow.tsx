import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme';
import type { UpcomingCollection } from '@/types/schedule';
import { formatShortDate, formatTimeRange } from '@/utils/format';

// "Plastic  7:00 AM - 10:00 AM" with the waste type colour, and a note when a holiday changed it
export function CollectionRow({ collection }: Readonly<{ collection: UpcomingCollection }>) {
  const cancelled = collection.status === 'CANCELLED';
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: collection.wasteType.color }]} />
      <View style={styles.text}>
        <Text style={[styles.name, cancelled && styles.struck]}>{collection.wasteType.name}</Text>
        <Text style={styles.time}>{formatTimeRange(collection.startTime, collection.endTime)}</Text>
        {cancelled && <Text style={styles.warning}>Cancelled: {collection.note}</Text>}
        {collection.status === 'RESCHEDULED' && collection.originalDate && (
          <Text style={styles.warning}>
            Moved from {formatShortDate(collection.originalDate)}: {collection.note}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, paddingVertical: 6 },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: 4 },
  text: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '600', color: colors.slate900 },
  struck: { textDecorationLine: 'line-through', color: colors.slate400 },
  time: { fontSize: 13, color: colors.slate500 },
  warning: { fontSize: 13, color: colors.amber600 },
});