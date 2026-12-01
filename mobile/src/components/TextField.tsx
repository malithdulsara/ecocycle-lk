import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors, radius } from '@/theme';

interface Props extends TextInputProps {
  label: string;
  hint?: string;
}

// A label with a text box under it
export function TextField({ label, hint, style, multiline, ...inputProps }: Readonly<Props>) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.slate400}
        multiline={multiline}
        style={[styles.input, multiline && styles.multiline, style]}
        {...inputProps}
      />
      {hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: colors.slate700 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.slate300,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    fontSize: 15,
    color: colors.slate900,
    backgroundColor: colors.white,
  },
  multiline: { minHeight: 100, paddingTop: 12, textAlignVertical: 'top' },
  hint: { fontSize: 12, color: colors.slate500 },
});