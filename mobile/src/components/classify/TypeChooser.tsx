import { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { scheduleApi } from '@/api/householdApi';
import { AppButton } from '@/components/AppButton';
import { ChoiceChips } from '@/components/ChoiceChips';
import { colors } from '@/theme';
import type { TypeScore } from '@/types/classification';
import type { WasteType } from '@/types/schedule';

interface Props {
  title: string;
  // The AI's guesses, shown first with their % (empty = show every waste type)
  guesses: TypeScore[];
  sending: boolean;
  onSend: (wasteTypeId: number, shareForTraining: boolean) => void;
  onCancel?: () => void;
}

// "Which one is it?": the user picks the right kind of waste and may share the photo to improve the AI
export function TypeChooser({ title, guesses, sending, onSend, onCancel }: Readonly<Props>) {
  const [allTypes, setAllTypes] = useState<WasteType[]>([]);
  const [showAll, setShowAll] = useState(guesses.length === 0);
  const [selected, setSelected] = useState<number | null>(null);
  const [share, setShare] = useState(false);

  useEffect(() => {
    scheduleApi
      .getWasteTypes()
      .then(setAllTypes)
      .catch(() => setAllTypes([]));
  }, []);

  const guessChoices = guesses.map((g) => ({
    value: g.wasteType.id,
    label: `${g.wasteType.name} ${Math.round(g.confidence * 100)}%`,
    color: g.wasteType.color,
  }));
  const otherChoices = allTypes
    .filter((t) => !guesses.some((g) => g.wasteType.id === t.id))
    .map((t) => ({ value: t.id, label: t.name, color: t.color }));

  return (
    <View style={styles.box}>
      {guessChoices.length > 0 && (
        <ChoiceChips label={title} choices={guessChoices} value={selected} onChange={setSelected} />
      )}
      {showAll ? (
        <ChoiceChips
          label={guessChoices.length > 0 ? 'Something else' : title}
          choices={otherChoices}
          value={selected}
          onChange={setSelected}
        />
      ) : (
        <Text style={styles.link} onPress={() => setShowAll(true)}>
          None of these? Show all kinds of waste
        </Text>
      )}

      <View style={styles.shareRow}>
        <Text style={styles.shareText}>Use my photo to teach the AI (it is not shown to anyone else)</Text>
        <Switch
          value={share}
          onValueChange={setShare}
          trackColor={{ true: colors.brand500, false: colors.slate300 }}
          thumbColor={colors.white}
          accessibilityLabel="Use my photo to teach the AI"
        />
      </View>

      <View style={styles.buttons}>
        {onCancel && <AppButton title="Back" variant="secondary" style={styles.flex} onPress={onCancel} />}
        <AppButton
          title="Save"
          icon="checkmark"
          style={styles.flex}
          loading={sending}
          disabled={selected === null}
          onPress={() => selected !== null && onSend(selected, share)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 14 },
  link: { fontSize: 14, fontWeight: '600', color: colors.brand700 },
  shareRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  shareText: { flex: 1, fontSize: 13, color: colors.slate600 },
  buttons: { flexDirection: 'row', gap: 8 },
  flex: { flex: 1 },
});