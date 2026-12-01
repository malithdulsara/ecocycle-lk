import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { complaintApi } from '@/api/householdApi';
import { AppButton } from '@/components/AppButton';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorBox, Loading } from '@/components/States';
import { useApiData } from '@/hooks/useApiData';
import { useReloadOnFocus } from '@/hooks/useReloadOnFocus';
import { colors } from '@/theme';
import { formatDateTime } from '@/utils/format';
import { COMPLAINT_CATEGORY_LABELS, COMPLAINT_STATUS } from '@/utils/labels';

// Complaints I reported and what the council did about them
export default function ComplaintsScreen() {
  const router = useRouter();
  const { data, loading, refreshing, error, reload, refresh } = useApiData(complaintApi.getMine, []);
  useReloadOnFocus(reload);

  if (loading) {
    return <Loading />;
  }
  if (error) {
    return <ErrorBox message={error} onRetry={reload} />;
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <AppButton title="Report a problem" icon="add" onPress={() => router.push('/new-complaint')} />
      {data.length === 0 && (
        <EmptyState icon="happy" title="No complaints" message="Missed pickup or illegal dumping? Tell the council here." />
      )}
      {data.map((complaint) => (
        <Card key={complaint.id}>
          <View style={styles.top}>
            <Text style={styles.title}>{COMPLAINT_CATEGORY_LABELS[complaint.category]}</Text>
            <Badge style={COMPLAINT_STATUS[complaint.status]} />
          </View>
          <Text style={styles.muted}>
            {complaint.trackingCode} · {complaint.wardName} · {formatDateTime(complaint.createdAt)}
          </Text>
          <Text style={styles.text}>{complaint.description}</Text>
          {complaint.officerName && <Text style={styles.muted}>Officer: {complaint.officerName}</Text>}
          {complaint.resolutionNote && <Text style={styles.answer}>Council: {complaint.resolutionNote}</Text>}
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.slate900 },
  text: { fontSize: 14, color: colors.slate700 },
  muted: { fontSize: 13, color: colors.slate500 },
  answer: { fontSize: 14, color: colors.brand700 },
});