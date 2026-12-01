import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme';

export interface Choice<T> {
  value: T;
  label: string;
  color?: string; // small dot before the label
}

interface Props<T> {
  label: string;
  choices: Choice<T>[];
  value: T | null;
  onChange: (value: T) => void;
}

// Pick one option from a row of pills (easier on a phone than a drop-down)
export function ChoiceChips<T extends string | number>({ label, choices, value, onChange }: Readonly<Props<T>>) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        {choices.map((choice) => {
          const selected = choice.value === value;
          return (
            <Pressable
              key={choice.value}
              onPress={() => onChange(choice.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[styles.chip, selected && styles.selected]}
            >
              {choice.color && <View style={[styles.dot, { backgroundColor: choice.color }]} />}
              <Text style={[styles.text, selected && styles.selectedText]}>{choice.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: colors.slate700 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.slate300,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.white,
  },
  selected: { borderColor: colors.brand600, backgroundColor: colors.brand50 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  text: { fontSize: 14, color: colors.slate700 },
  selectedText: { color: colors.brand700, fontWeight: '600' },
});