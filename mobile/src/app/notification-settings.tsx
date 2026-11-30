import { useState } from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import { getErrorMessage } from '@/api/client';
import { notificationApi } from '@/api/notificationApi';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { ErrorBox, Loading } from '@/components/States';
import { useApiData } from '@/hooks/useApiData';
import { canUsePush } from '@/notifications/push';
import { colors } from '@/theme';
import type { NotificationPreferences, PreferencesRequest } from '@/types/notification';

type Setting = keyof PreferencesRequest;

const NOTHING: NotificationPreferences | null = null;

// Email / SMS / reminder switches (the same settings as the web portal). Saved straight away.
export default function NotificationSettingsScreen() {
  const { data: prefs, setData, loading, error, reload } = useApiData(notificationApi.getPreferences, NOTHING);
  const [saving, setSaving] = useState(false);

  async function toggle(key: Setting, value: boolean) {
    if (!prefs) {
      return;
    }
    setSaving(true);
    try {
      setData(
        await notificationApi.updatePreferences({
          emailEnabled: prefs.emailEnabled,
          smsEnabled: prefs.smsEnabled,
          collectionReminders: prefs.collectionReminders,
          [key]: value,
        }),
      );
    } catch (e) {
      Alert.alert('Could not save', getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <Loading />;
  }
  if (error || !prefs) {
    return <ErrorBox message={error ?? 'Could not load your settings'} onRetry={reload} />;
  }

  const rows: { key: Setting; title: string; text: string; disabled?: boolean }[] = [
    { key: 'collectionReminders', title: 'Collection reminders', text: 'The evening before your waste is collected' },
    { key: 'emailEnabled', title: 'Email', text: `A copy of each notification to ${prefs.email}` },
    {
      key: 'smsEnabled',
      title: 'SMS',
      text: prefs.phone ? `Collections, pickups and complaints to ${prefs.phone}` : 'Add a phone number to get SMS',
      disabled: !prefs.phone,
    },
  ];

  return (
    <Screen>
      <Card>
        <Text style={styles.push}>
          {canUsePush()
            ? 'Push notifications are on for this phone. You can turn them off in your phone settings.'
            : 'Push notifications need the installed EcoCycle LK app (they do not work in Expo Go).'}
        </Text>
      </Card>
      <Card style={styles.list}>
        {rows.map((row) => (
          <View key={row.key} style={styles.row}>
            <View style={styles.text}>
              <Text style={styles.title}>{row.title}</Text>
              <Text style={styles.muted}>{row.text}</Text>
            </View>
            <Switch
              value={prefs[row.key] && !row.disabled}
              disabled={saving || row.disabled}
              onValueChange={(value) => void toggle(row.key, value)}
              trackColor={{ true: colors.brand500, false: colors.slate300 }}
              thumbColor={colors.white}
              accessibilityLabel={row.title}
            />
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  push: { fontSize: 14, color: colors.slate600 },
  list: { paddingVertical: 4, gap: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontWeight: '600', color: colors.slate900 },
  muted: { fontSize: 13, color: colors.slate500 },
});