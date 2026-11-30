import { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { getErrorMessage } from '@/api/client';
import { addressApi, fileApi, pickupApi, scheduleApi } from '@/api/householdApi';
import { AppButton } from '@/components/AppButton';
import { ChoiceChips } from '@/components/ChoiceChips';
import { PhotoField, type PickedPhoto } from '@/components/PhotoField';
import { Screen } from '@/components/Screen';
import { ErrorBox, Loading } from '@/components/States';
import { TextField } from '@/components/TextField';
import { useApiData } from '@/hooks/useApiData';
import { colors } from '@/theme';
import type { Address } from '@/types/address';
import type { WasteType } from '@/types/schedule';
import { formatShortDate, isoDate } from '@/utils/format';

interface FormData {
  addresses: Address[]; // only addresses inside a ward we serve
  wasteTypes: WasteType[];
}

const EMPTY: FormData = { addresses: [], wasteTypes: [] };
// Choose from tomorrow up to 2 weeks ahead
const DATES = Array.from({ length: 14 }, (_, i) => isoDate(i + 1));

async function loadForm(): Promise<FormData> {
  const [addresses, wasteTypes] = await Promise.all([addressApi.getMine(), scheduleApi.getWasteTypes()]);
  return { addresses: addresses.filter((a) => a.wardId !== null), wasteTypes };
}

// Ask the council for a special or bulk pickup
export default function NewPickupScreen() {
  const router = useRouter();
  const { data, loading, error, reload } = useApiData(loadForm, EMPTY);
  const [addressId, setAddressId] = useState<number | null>(null);
  const [wasteTypeId, setWasteTypeId] = useState<number | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [saving, setSaving] = useState(false);

  // The default address is chosen until the user picks another one
  const defaultAddress = data.addresses.find((a) => a.isDefault) ?? data.addresses[0];
  const selectedAddress = addressId ?? defaultAddress?.id ?? null;

  const submit = useCallback(async () => {
    if (selectedAddress === null || wasteTypeId === null || date === null || description.trim().length < 5) {
      Alert.alert('Almost there', 'Choose the address, waste type and date, and describe the waste.');
      return;
    }
    setSaving(true);
    try {
      const photoFileName = photo ? await fileApi.uploadImage(photo.uri, photo.mimeType) : null;
      await pickupApi.create({
        addressId: selectedAddress,
        wasteTypeId,
        preferredDate: date,
        description: description.trim(),
        photoFileName,
      });
      Alert.alert('Request sent', 'The council will check it and tell you the collection date.');
      router.back();
    } catch (e) {
      Alert.alert('Could not send', getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }, [selectedAddress, wasteTypeId, date, description, photo, router]);

  if (loading) {
    return <Loading />;
  }
  if (error) {
    return <ErrorBox message={error} onRetry={reload} />;
  }
  if (data.addresses.length === 0) {
    return (
      <Screen>
        <Text style={styles.note}>
          Add your home address on the EcoCycle LK website (My addresses) first. Then you can ask for a pickup here.
        </Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <ChoiceChips
        label="Address"
        choices={data.addresses.map((a) => ({ value: a.id, label: `${a.label}: ${a.addressLine}` }))}
        value={selectedAddress}
        onChange={setAddressId}
      />
      <ChoiceChips
        label="Waste type"
        choices={data.wasteTypes.map((w) => ({ value: w.id, label: w.name, color: w.color }))}
        value={wasteTypeId}
        onChange={setWasteTypeId}
      />
      <ChoiceChips
        label="Preferred date"
        choices={DATES.map((d) => ({ value: d, label: formatShortDate(d) }))}
        value={date}
        onChange={setDate}
      />
      <TextField
        label="What needs to be collected?"
        value={description}
        onChangeText={setDescription}
        placeholder="e.g. An old sofa and two chairs"
        multiline
        maxLength={500}
      />
      <PhotoField photo={photo} onChange={setPhoto} />
      <AppButton title="Send request" icon="send" loading={saving} onPress={() => void submit()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: 15, color: colors.slate600, lineHeight: 22 },
});