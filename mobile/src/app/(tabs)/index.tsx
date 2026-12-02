import { useCallback, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRouter } from 'expo-router';
import { scheduleApi, trackingApi } from '@/api/householdApi';
import { useAuth } from '@/auth/useAuth';
import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { CollectionRow } from '@/components/CollectionRow';
import { HeaderBell } from '@/components/HeaderBell';
import { Screen } from '@/components/Screen';
import { ErrorBox, Loading } from '@/components/States';
import { useApiData } from '@/hooks/useApiData';
import { useReloadOnFocus } from '@/hooks/useReloadOnFocus';
import { colors, radius } from '@/theme';
import type { WardCollections } from '@/types/schedule';
import type { WardTrucks } from '@/types/tracking';
import { formatDayHeading, formatEta } from '@/utils/format';
import type { IconName } from '@/utils/labels';

interface HomeData {
  schedule: WardCollections | null;
  scheduleError: string | null; // e.g. "Add your home address first"
  trucks: WardTrucks | null;
}

const EMPTY: HomeData = { schedule: null, scheduleError: null, trucks: null };

async function loadHome(): Promise<HomeData> {
  const [schedule, trucks] = await Promise.allSettled([scheduleApi.getMine(7), trackingApi.getMyWard()]);
  if (schedule.status === 'rejected' && trucks.status === 'rejected') {
    throw schedule.reason;
  }
  return {
    schedule: schedule.status === 'fulfilled' ? schedule.value : null,
    scheduleError: schedule.status === 'rejected' ? messageOf(schedule.reason) : null,
    trucks: trucks.status === 'fulfilled' ? trucks.value : null,
  };
}

function messageOf(error: unknown): string {
  const body = (error as { response?: { data?: { message?: string } } }).response?.data;
  return body?.message ?? 'Could not load your schedule';
}

const ACTIONS: { label: string; icon: IconName; screen: '/new-pickup' | '/new-complaint' | '/points' | '/truck-map' }[] = [
  { label: 'Request a pickup', icon: 'bus', screen: '/new-pickup' },
  { label: 'Report a problem', icon: 'alert-circle', screen: '/new-complaint' },
  { label: 'My QR card', icon: 'qr-code', screen: '/points' },
  { label: 'Truck map', icon: 'map', screen: '/truck-map' },
];

export default function HomeScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const navigation = useNavigation();
  const { data, loading, refreshing, error, reload, refresh } = useApiData(loadHome, EMPTY);
  useReloadOnFocus(reload);

  // Bell on the right of the top bar
  const headerRight = useCallback(() => <HeaderBell />, []);
  useEffect(() => {
    navigation.setOptions({ headerRight });
  }, [navigation, headerRight]);

  if (loading) {
    return <Loading />;
  }
  if (error) {
    return <ErrorBox message={error} onRetry={reload} />;
  }

  const firstName = user?.fullName.split(' ')[0] ?? '';
  const upcoming = data.schedule?.collections.filter((c) => c.status !== 'CANCELLED') ?? [];
  const nextDate = upcoming[0]?.date ?? null;
  const nextCollections = upcoming.filter((c) => c.date === nextDate);
  const nearest = data.trucks?.trucks[0] ?? null;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <View style={styles.hero}>
        <Text style={styles.hello}>Hi {firstName} 👋</Text>
        <Text style={styles.heroText}>
          {data.schedule ? `${data.schedule.wardName}, ${data.schedule.councilName}` : 'Welcome to EcoCycle LK'}
        </Text>
      </View>

      <Card>
        <Text style={styles.cardTitle}>Next collection</Text>
        {data.scheduleError && <Text style={styles.muted}>{data.scheduleError}. You can add it on the website.</Text>}
        {!data.scheduleError && nextDate === null && <Text style={styles.muted}>No collections in the next 7 days.</Text>}
        {nextDate && (
          <>
            <Text style={styles.day}>{formatDayHeading(nextDate)}</Text>
            {nextCollections.map((collection) => (
              <CollectionRow key={`${collection.wasteType.id}-${collection.startTime}`} collection={collection} />
            ))}
          </>
        )}
      </Card>

      {data.trucks && (
        <Card>
          <View style={styles.truckRow}>
            <View style={[styles.truckIcon, nearest ? styles.truckOn : styles.truckOff]}>
              <Ionicons name="bus" size={22} color={nearest ? colors.sky600 : colors.slate400} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>{nearest ? nearest.truck.registrationNumber : 'No truck on the road'}</Text>
              <Text style={styles.muted}>
                {nearest?.etaMinutes != null
                  ? `Reaches your home in ${formatEta(nearest.etaMinutes)}`
                  : `No truck is collecting in ${data.trucks.wardName} right now`}
              </Text>
            </View>
          </View>
          {nearest && <AppButton title="Watch it live" icon="map" variant="secondary" onPress={() => router.push('/truck-map')} />}
        </Card>
      )}

        {/* Camera button for the AI waste check (SRS UI-02) */}
      <Pressable style={({ pressed }) => [styles.scan, pressed && styles.pressed]} onPress={() => router.push('/classify')}>
        <View style={styles.scanIcon}>
          <Ionicons name="camera" size={26} color={colors.white} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.scanTitle}>Which bin does it go in?</Text>
          <Text style={styles.scanText}>Take a photo and the AI tells you</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.brand700} />
      </Pressable>

      <View style={styles.grid}>
        {ACTIONS.map((action) => (
          <Pressable
            key={action.screen}
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}
            onPress={() => router.push(action.screen)}
          >
            <View style={styles.actionIcon}>
              <Ionicons name={action.icon} size={22} color={colors.brand600} />
            </View>
            <Text style={styles.actionText}>{action.label}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.brand600, borderRadius: radius.lg, padding: 20, gap: 4 },
  hello: { color: colors.white, fontSize: 22, fontWeight: '700' },
  heroText: { color: colors.brand100, fontSize: 14 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: colors.slate900 },
  day: { fontSize: 14, fontWeight: '600', color: colors.brand700 },
  muted: { fontSize: 14, color: colors.slate500 },
  truckRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  truckIcon: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  truckOn: { backgroundColor: colors.sky50 },
  truckOff: { backgroundColor: colors.slate100 },
  flex: { flex: 1, gap: 2 },
  scan: {flexDirection: 'row',alignItems: 'center',gap: 14,backgroundColor: colors.brand50,borderRadius: radius.lg,borderWidth: 1,borderColor: colors.brand100,padding: 16,},
  scanIcon: {width: 48,height: 48,borderRadius: radius.md,alignItems: 'center',justifyContent: 'center',backgroundColor: colors.brand600,},
  scanTitle: { fontSize: 16, fontWeight: '700', color: colors.brand800 },
  scanText: { fontSize: 13, color: colors.brand700 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  action: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.slate200,
    padding: 16,
    gap: 10,
  },
  pressed: { opacity: 0.6 },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand50,
  },
  actionText: { fontSize: 14, fontWeight: '600', color: colors.slate900 },
});