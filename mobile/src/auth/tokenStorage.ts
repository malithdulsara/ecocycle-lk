import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Saves the JWT tokens in the phone's secure storage (Keychain / Keystore),
// so the user stays logged in after closing the app.
// The tokens are also kept in memory, because the API client needs them straight away.
const ACCESS_TOKEN_KEY = 'ecocycle.accessToken';
const REFRESH_TOKEN_KEY = 'ecocycle.refreshToken';

let accessToken: string | null = null;
let refreshToken: string | null = null;

// SecureStore does not work in a web browser (only used when testing with "npx expo start --web")
const isWeb = Platform.OS === 'web';

async function read(key: string): Promise<string | null> {
  return isWeb ? globalThis.localStorage.getItem(key) : SecureStore.getItemAsync(key);
}

async function write(key: string, value: string | null): Promise<void> {
  if (isWeb) {
    if (value === null) {
      globalThis.localStorage.removeItem(key);
    } else {
      globalThis.localStorage.setItem(key, value);
    }
    return;
  }
  if (value === null) {
    await SecureStore.deleteItemAsync(key);
  } else {
    await SecureStore.setItemAsync(key, value);
  }
}

export const tokenStorage = {
  // Call once when the app starts
  async load(): Promise<void> {
    accessToken = await read(ACCESS_TOKEN_KEY);
    refreshToken = await read(REFRESH_TOKEN_KEY);
  },

  getAccessToken: () => accessToken,
  getRefreshToken: () => refreshToken,

  async save(newAccessToken: string, newRefreshToken: string): Promise<void> {
    accessToken = newAccessToken;
    refreshToken = newRefreshToken;
    await write(ACCESS_TOKEN_KEY, newAccessToken);
    await write(REFRESH_TOKEN_KEY, newRefreshToken);
  },

  async clear(): Promise<void> {
    accessToken = null;
    refreshToken = null;
    await write(ACCESS_TOKEN_KEY, null);
    await write(REFRESH_TOKEN_KEY, null);
  },
};