import { useCallback } from 'react';
import { StyleSheet, Text } from 'react-native';
import { scheduleApi } from '@/api/householdApi';
import { Card } from '@/components/Card';
import { CollectionRow } from '@/components/CollectionRow';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorBox, Loading } from '@/components/States';
import { useApiData } from '@/hooks/useApiData';
import { colors } from '@/theme';
import type { UpcomingCollection, WardCollections } from '@/types/schedule';
import { formatDayHeading } from '@/utils/format';

const DAYS = 14;

// Collections of the next 2 weeks, one card per day
export default function ScheduleScreen() {
  const load = useCallback(() => scheduleApi.getMine(DAYS), []);
  const { data, loading, refreshing, error, reload, refresh } = useApiData<WardCollections | null>(load, null);

  if (loading) {
    return <Loading />;
  }
  if (error || !data) {
    return <ErrorBox message={error ?? 'Could not load your schedule'} onRetry={reload} />;
  }

  // { "2026-12-01": [Plastic, Paper], ... } in date order
  const byDate = new Map<string, UpcomingCollection[]>();
  for (const collection of data.collections) {
    byDate.set(collection.date, [...(byDate.get(collection.date) ?? []), collection]);
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Text style={styles.ward}>
        {data.wardName}, {data.councilName}
      </Text>
      {byDate.size === 0 && (
        <EmptyState icon="calendar" title="No collections" message={`Nothing is planned in the next ${DAYS} days.`} />
      )}
      {[...byDate.entries()].map(([date, collections]) => (
        <Card key={date}>
          <Text style={styles.day}>{formatDayHeading(date)}</Text>
          {collections.map((collection) => (
            <CollectionRow key={`${collection.wasteType.id}-${collection.startTime}`} collection={collection} />
          ))}
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  ward: { fontSize: 14, color: colors.slate500 },
  day: { fontSize: 16, fontWeight: '600', color: colors.slate900 },
});