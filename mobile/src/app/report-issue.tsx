import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { getErrorMessage } from '@/api/client';
import { issueApi } from '@/api/driverApi';
import { fileApi } from '@/api/householdApi';
import { AppButton } from '@/components/AppButton';
import { ChoiceChips } from '@/components/ChoiceChips';
import { PhotoField, type PickedPhoto } from '@/components/PhotoField';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { colors, radius } from '@/theme';
import type { RouteIssueType } from '@/types/driver';
import { ISSUE_TYPES } from '@/utils/labels';

interface Spot {
  latitude: number;
  longitude: number;
}

// Driver: tell the council about a breakdown, a blocked road, a place the truck cannot reach, ...
// Opened with ?routeId=4 (from the route) or ?pickupId=6 (from a pickup), or nothing.
export default function ReportIssueScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ routeId?: string; pickupId?: string }>();
  const routeId = params.routeId ? Number(params.routeId) : null;
  const pickupId = params.pickupId ? Number(params.pickupId) : null;

  const [type, setType] = useState<RouteIssueType | null>(pickupId ? 'NO_ACCESS' : null);
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [saving, setSaving] = useState(false);

  // Find where the driver is (the council sees it on the map). Not required.
  useEffect(() => {
    let active = true;
    Location.getForegroundPermissionsAsync()
      .then(async (permission) => {
        const granted = permission.granted || (await Location.requestForegroundPermissionsAsync()).granted;
        if (!granted) {
          return;
        }
        const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (active) {
          setSpot({ latitude: position.coords.latitude, longitude: position.coords.longitude });
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  async function submit() {
    if (type === null || description.trim().length < 5) {
      Alert.alert('Almost there', 'Choose the problem and describe it in a few words.');
      return;
    }
    setSaving(true);
    try {
      const photoFileName = photo ? await fileApi.uploadImage(photo.uri, photo.mimeType) : null;
      await issueApi.report({
        type,
        description: description.trim(),
        routeId,
        pickupId,
        latitude: spot?.latitude ?? null,
        longitude: spot?.longitude ?? null,
        photoFileName,
      });
      Alert.alert('Sent', 'The council officers were told. You will get a notification when they answer.');
      router.back();
    } catch (e) {
      Alert.alert('Could not send', getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  let about = 'Your current route (if one is in progress)';
  if (pickupId) {
    about = `Special pickup #${pickupId}`;
  } else if (routeId) {
    about = `Route #${routeId}`;
  }

  return (
    <Screen>
      <View style={styles.about}>
        <Text style={styles.aboutText}>About: {about}</Text>
        <Text style={styles.aboutText}>{spot ? 'Your location will be sent with it.' : 'Finding your location...'}</Text>
      </View>
      <ChoiceChips
        label="What happened?"
        choices={ISSUE_TYPES.map((t) => ({ value: t.value, label: t.label }))}
        value={type}
        onChange={setType}
      />
      <TextField
        label="Describe it"
        value={description}
        onChangeText={setDescription}
        placeholder="e.g. The road is flooded near the temple"
        multiline
        maxLength={1000}
      />
      <PhotoField photo={photo} onChange={setPhoto} />
      <AppButton title="Send to the council" icon="send" loading={saving} onPress={() => void submit()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  about: { gap: 2, padding: 12, borderRadius: radius.md, backgroundColor: colors.slate100 },
  aboutText: { fontSize: 13, color: colors.slate600 },
});