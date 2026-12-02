import { useState } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { fileUrl, getErrorMessage } from '@/api/client';
import { classificationApi } from '@/api/classificationApi';
import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { ClassifyResultView } from '@/components/classify/ClassifyResultView';
import { Screen } from '@/components/Screen';
import { useApiData } from '@/hooks/useApiData';
import { colors, radius } from '@/theme';
import type { Classification, ClassifyResult, PhoneLocation } from '@/types/classification';
import { timeAgo } from '@/utils/format';

// A square crop (the AI looks at a square), not full quality (smaller upload, still clear enough)
const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [1, 1] };

// "What bin does it go in?": take a photo of one item, the AI says what kind of waste it is
export default function ClassifyScreen() {
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [result, setResult] = useState<ClassifyResult | null>(null);
  const [location, setLocation] = useState<PhoneLocation | null>(null);
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);
  const history = useApiData(classificationApi.getMine, []);

  async function pick(fromCamera: boolean) {
    const permission = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Allow access in your phone settings to take or choose a photo.');
      return;
    }
    const picked = fromCamera ? await ImagePicker.launchCameraAsync(OPTIONS) : await ImagePicker.launchImageLibraryAsync(OPTIONS);
    if (picked.canceled) {
      return;
    }
    const asset = picked.assets[0];
    setPhotoUri(asset.uri);
    setResult(null);
    setChecking(true);
    try {
      const here = await phoneLocation();
      setLocation(here);
      setResult(await classificationApi.classify(asset.uri, asset.mimeType ?? 'image/jpeg', here));
      history.reload();
    } catch (e) {
      setPhotoUri(null);
      Alert.alert('Could not check the photo', getErrorMessage(e));
    } finally {
      setChecking(false);
    }
  }

  async function sendFeedback(wasteTypeId: number, shareForTraining: boolean) {
    if (!result) {
      return;
    }
    setSending(true);
    try {
      const updated = await classificationApi.giveFeedback(result.classification.id, {
        wasteTypeId,
        shareForTraining,
        ...(location ?? {}),
      });
      // Keep the AI's guesses; only the answer and the guide change
      setResult({ ...updated, alternatives: result.alternatives });
      history.reload();
    } catch (e) {
      Alert.alert('Could not save', getErrorMessage(e));
    } finally {
      setSending(false);
    }
  }

  function startAgain() {
    setPhotoUri(null);
    setResult(null);
  }

  if (checking && photoUri) {
    return (
      <Screen>
        <Image source={{ uri: photoUri }} style={styles.photo} />
        <View style={styles.checking}>
          <ActivityIndicator size="large" color={colors.brand600} />
          <Text style={styles.checkingText}>Looking at your photo...</Text>
        </View>
      </Screen>
    );
  }

  if (result) {
    return (
      <Screen>
        <ClassifyResultView result={result} sending={sending} onFeedback={(id, share) => void sendFeedback(id, share)} />
        <AppButton title="Check another item" icon="camera" onPress={startAgain} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Card style={styles.intro}>
        <View style={styles.introIcon}>
          <Ionicons name="scan" size={30} color={colors.brand600} />
        </View>
        <Text style={styles.introTitle}>Not sure which bin?</Text>
        <Text style={styles.introText}>
          Take a photo of one item. The AI tells you what kind of waste it is, when it is collected and where to recycle it.
        </Text>
        <AppButton title="Take a photo" icon="camera" style={styles.wide} onPress={() => void pick(true)} />
        <AppButton title="Choose from gallery" icon="images" variant="secondary" style={styles.wide} onPress={() => void pick(false)} />
        <Text style={styles.hint}>Tip: one item, good light, plain background.</Text>
      </Card>

      {history.data.length > 0 && (
        <Card>
          <Text style={styles.cardTitle}>Your recent photos</Text>
          {history.data.slice(0, 8).map((item) => (
            <HistoryRow key={item.id} item={item} />
          ))}
        </Card>
      )}
    </Screen>
  );
}

function HistoryRow({ item }: Readonly<{ item: Classification }>) {
  const type = item.correctedType ?? item.predictedType;
  return (
    <View style={styles.historyRow}>
      <Image source={{ uri: fileUrl(item.photoFileName) }} style={styles.thumb} />
      <View style={styles.flex}>
        <View style={styles.typeRow}>
          <View style={[styles.dot, { backgroundColor: type.color }]} />
          <Text style={styles.historyType}>{type.name}</Text>
        </View>
        <Text style={styles.muted}>
          {item.correctedType ? 'Your answer' : `${item.itemName}, ${Math.round(item.confidence * 100)}% sure`} ·{' '}
          {timeAgo(item.createdAt)}
        </Text>
      </View>
    </View>
  );
}

// The phone's location, only if the user already allowed it (we do not ask just for this).
// Used to list the nearest collection centres; without it the backend uses the home address.
async function phoneLocation(): Promise<PhoneLocation | null> {
  try {
    const permission = await Location.getForegroundPermissionsAsync();
    if (!permission.granted) {
      return null;
    }
    const position = await Location.getLastKnownPositionAsync();
    return position ? { latitude: position.coords.latitude, longitude: position.coords.longitude } : null;
  } catch {
    return null;
  }
}

const styles = StyleSheet.create({
  photo: { width: '100%', aspectRatio: 1, borderRadius: radius.lg, backgroundColor: colors.slate100 },
  checking: { alignItems: 'center', gap: 12, paddingVertical: 16 },
  checkingText: { fontSize: 15, color: colors.slate600 },
  intro: { alignItems: 'center', paddingVertical: 24, gap: 12 },
  introIcon: {
    width: 60,
    height: 60,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand50,
  },
  introTitle: { fontSize: 20, fontWeight: '700', color: colors.slate900 },
  introText: { fontSize: 14, color: colors.slate600, textAlign: 'center' },
  wide: { alignSelf: 'stretch' },
  hint: { fontSize: 13, color: colors.slate500 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: colors.slate900 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  thumb: { width: 48, height: 48, borderRadius: radius.sm, backgroundColor: colors.slate100 },
  flex: { flex: 1, gap: 2 },
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  historyType: { fontSize: 15, fontWeight: '600', color: colors.slate900 },
  muted: { fontSize: 13, color: colors.slate500 },
});
