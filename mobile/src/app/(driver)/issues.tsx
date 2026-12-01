import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { issueApi } from '@/api/driverApi';
import { AppButton } from '@/components/AppButton';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorBox, Loading } from '@/components/States';
import { useApiData } from '@/hooks/useApiData';
import { useReloadOnFocus } from '@/hooks/useReloadOnFocus';
import { colors, radius } from '@/theme';
import { formatDateTime } from '@/utils/format';
import { ISSUE_STATUS, ISSUE_TYPES, issueTypeLabel } from '@/utils/labels';

// Driver: problems I reported and what the council did about them
export default function IssuesScreen() {
  const router = useRouter();
  const { data, loading, refreshing, error, reload, refresh } = useApiData(issueApi.getMine, []);
  useReloadOnFocus(reload);

  if (loading) {
    return <Loading />;
  }
  if (error) {
    return <ErrorBox message={error} onRetry={reload} />;
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <AppButton title="Report a problem" icon="warning" onPress={() => router.push('/report-issue')} />
      {data.length === 0 && (
        <EmptyState
          icon="checkmark-done-circle"
          title="No reports"
          message="Tell the council right away about a breakdown, a blocked road or a place you cannot reach."
        />
      )}
      {data.map((issue) => {
        const icon = ISSUE_TYPES.find((t) => t.value === issue.type)?.icon ?? 'warning';
        const where = [issue.registrationNumber, issue.pickupAddress ?? issue.wardName].filter(Boolean).join(' · ');
        return (
          <Card key={issue.id}>
            <View style={styles.top}>
              <Ionicons name={icon} size={18} color={colors.slate700} />
              <Text style={styles.title}>{issueTypeLabel(issue.type)}</Text>
            </View>
            <Badge style={ISSUE_STATUS[issue.status]} />
            <Text style={styles.text}>{issue.description}</Text>
            <Text style={styles.muted}>
              {formatDateTime(issue.createdAt)}
              {where ? ` · ${where}` : ''}
            </Text>
            {issue.resolutionNote && (
              <View style={styles.answer}>
                <Text style={styles.answerTitle}>{issue.resolvedByName ?? 'Council'}</Text>
                <Text style={styles.text}>{issue.resolutionNote}</Text>
              </View>
            )}
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.slate900 },
  text: { fontSize: 14, color: colors.slate700 },
  muted: { fontSize: 13, color: colors.slate500 },
  answer: { gap: 2, padding: 10, borderRadius: radius.md, backgroundColor: colors.brand50 },
  answerTitle: { fontSize: 13, fontWeight: '700', color: colors.brand700 },
});