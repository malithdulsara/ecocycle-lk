import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { getErrorMessage } from '@/api/client';
import { addressApi, complaintApi, fileApi } from '@/api/householdApi';
import { AppButton } from '@/components/AppButton';
import { ChoiceChips } from '@/components/ChoiceChips';
import { LeafletMap } from '@/components/LeafletMap';
import { PhotoField, type PickedPhoto } from '@/components/PhotoField';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { colors } from '@/theme';
import type { ComplaintCategory } from '@/types/complaint';
import { COMPLAINT_CATEGORIES, COMPLAINT_CATEGORY_LABELS } from '@/utils/labels';

interface Spot {
  latitude: number;
  longitude: number;
  label: string;
}

// Report a missed pickup, illegal dumping, ... with the place on the map
export default function NewComplaintScreen() {
  const router = useRouter();
  const [category, setCategory] = useState<ComplaintCategory | null>(null);
  const [description, setDescription] = useState('');
  const [landmark, setLandmark] = useState('');
  const [spot, setSpot] = useState<Spot | null>(null);
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);

  async function useMyLocation() {
    setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Location is off', 'Allow location in your phone settings, or use your home address.');
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setSpot({ latitude: position.coords.latitude, longitude: position.coords.longitude, label: 'You are here' });
    } catch (e) {
      Alert.alert('Could not find your location', getErrorMessage(e));
    } finally {
      setLocating(false);
    }
  }

  async function useHome() {
    try {
      const addresses = await addressApi.getMine();
      const home = addresses.find((a) => a.isDefault) ?? addresses[0];
      if (!home) {
        Alert.alert('No address', 'Add your home address on the website first, or use your location.');
        return;
      }
      setSpot({ latitude: home.latitude, longitude: home.longitude, label: home.label });
    } catch (e) {
      Alert.alert('Could not load your address', getErrorMessage(e));
    }
  }

  async function submit() {
    if (category === null || spot === null || description.trim().length < 10) {
      Alert.alert('Almost there', 'Choose the problem and the place, and describe it (at least 10 letters).');
      return;
    }
    setSaving(true);
    try {
      const photoFileName = photo ? await fileApi.uploadImage(photo.uri, photo.mimeType) : null;
      const complaint = await complaintApi.create({
        category,
        description: description.trim(),
        latitude: spot.latitude,
        longitude: spot.longitude,
        landmark: landmark.trim() || null,
        photoFileName,
      });
      Alert.alert('Thank you', `Your complaint ${complaint.trackingCode} was sent to ${complaint.councilName}.`);
      router.back();
    } catch (e) {
      Alert.alert('Could not send', getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <ChoiceChips
        label="What is the problem?"
        choices={COMPLAINT_CATEGORIES.map((c) => ({ value: c, label: COMPLAINT_CATEGORY_LABELS[c] }))}
        value={category}
        onChange={setCategory}
      />

      <View style={styles.field}>
        <Text style={styles.label}>Where is it?</Text>
        <View style={styles.row}>
          <AppButton
            title="My location"
            icon="locate"
            variant="secondary"
            style={styles.flex}
            loading={locating}
            onPress={() => void useMyLocation()}
          />
          <AppButton title="My home" icon="home" variant="secondary" style={styles.flex} onPress={() => void useHome()} />
        </View>
        {spot && (
          <LeafletMap
            height={200}
            markers={[{ id: 'spot', latitude: spot.latitude, longitude: spot.longitude, label: spot.label, kind: 'pin' }]}
          />
        )}
      </View>

      <TextField
        label="Describe it"
        value={description}
        onChangeText={setDescription}
        placeholder="e.g. The truck did not come on Monday"
        multiline
        maxLength={1000}
      />
      <TextField
        label="Landmark (optional)"
        value={landmark}
        onChangeText={setLandmark}
        placeholder="e.g. Near the temple"
        maxLength={200}
      />
      <PhotoField photo={photo} onChange={setPhoto} />
      <AppButton title="Send complaint" icon="send" loading={saving} onPress={() => void submit()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: colors.slate700 },
  row: { flexDirection: 'row', gap: 8 },
  flex: { flex: 1 },
});