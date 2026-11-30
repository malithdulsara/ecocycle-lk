import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { colors, radius } from '@/theme';
import { AppButton } from './AppButton';

export interface PickedPhoto {
  uri: string;
  mimeType: string;
}

interface Props {
  photo: PickedPhoto | null;
  onChange: (photo: PickedPhoto | null) => void;
}

const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6, allowsEditing: true };

// Take a photo or choose one from the gallery. It is uploaded when the form is sent.
export function PhotoField({ photo, onChange }: Readonly<Props>) {
  async function pick(fromCamera: boolean) {
    const permission = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Allow access in your phone settings to add a photo.');
      return;
    }
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync(OPTIONS)
      : await ImagePicker.launchImageLibraryAsync(OPTIONS);
    if (!result.canceled) {
      const asset = result.assets[0];
      onChange({ uri: asset.uri, mimeType: asset.mimeType ?? 'image/jpeg' });
    }
  }

  return (
    <View style={styles.field}>
      <Text style={styles.label}>Photo (optional)</Text>
      {photo ? (
        <View>
          <Image source={{ uri: photo.uri }} style={styles.preview} />
          <Pressable style={styles.remove} onPress={() => onChange(null)} accessibilityLabel="Remove photo">
            <Ionicons name="close" size={18} color={colors.white} />
          </Pressable>
        </View>
      ) : (
        <View style={styles.row}>
          <AppButton title="Camera" icon="camera" variant="secondary" style={styles.flex} onPress={() => void pick(true)} />
          <AppButton title="Gallery" icon="images" variant="secondary" style={styles.flex} onPress={() => void pick(false)} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: colors.slate700 },
  row: { flexDirection: 'row', gap: 8 },
  flex: { flex: 1 },
  preview: { width: '100%', height: 200, borderRadius: radius.md, backgroundColor: colors.slate100 },
  remove: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15,23,42,0.7)',
  },
});
