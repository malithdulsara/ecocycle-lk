import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getErrorMessage } from '@/api/client';
import { useAuth } from '@/auth/useAuth';
import { AppButton } from '@/components/AppButton';
import { TextField } from '@/components/TextField';
import { colors } from '@/theme';

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleLogin() {
    if (!email.trim() || !password) {
      setError('Enter your email and password');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      // When this works, the app opens the Home tab by itself
      await login(email, password);
    } catch (e) {
      setError(getErrorMessage(e));
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.page}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.logo}>
            <Ionicons name="leaf" size={36} color={colors.white} />
          </View>
          <Text style={styles.title}>EcoCycle LK</Text>
          <Text style={styles.subtitle}>Collection days, pickups and recycling points in your pocket</Text>

          <View style={styles.form}>
            <TextField
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              testID="email"
            />
            <TextField
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Your password"
              secureTextEntry
              autoComplete="password"
              onSubmitEditing={() => void handleLogin()}
              testID="password"
            />
            {error && <Text style={styles.error}>{error}</Text>}
            <AppButton title="Log in" onPress={() => void handleLogin()} loading={busy} />
          </View>

          <Text style={styles.note}>No account yet? Register on the EcoCycle LK website.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.brand50 },
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 8 },
  logo: {
    alignSelf: 'center',
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand600,
    marginBottom: 8,
  },
  title: { fontSize: 28, fontWeight: '700', color: colors.slate900, textAlign: 'center' },
  subtitle: { fontSize: 15, color: colors.slate600, textAlign: 'center', marginBottom: 16 },
  form: { gap: 14, backgroundColor: colors.white, borderRadius: 20, padding: 20 },
  error: { color: colors.red600, fontSize: 14 },
  note: { marginTop: 16, textAlign: 'center', fontSize: 13, color: colors.slate500 },
});