import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi } from '@/api/authApi';
import { setSessionExpiredHandler } from '@/api/client';
import { unregisterPush } from '@/notifications/push';
import type { User } from '@/types/api';
import { AuthContext } from './AuthContext';
import { tokenStorage } from './tokenStorage';

// This app is only for households. Drivers get their own screens in Step 14.
const APP_ROLE = 'HOUSEHOLD';

// Keeps the logged-in user for the whole app
export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // When the app opens: read the saved tokens, then load the user from /users/me
  useEffect(() => {
    setSessionExpiredHandler(() => setUser(null));
    tokenStorage
      .load()
      .then(async () => {
        if (tokenStorage.getAccessToken()) {
          setUser(await authApi.getMe());
        }
      })
      .catch(() => tokenStorage.clear())
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const auth = await authApi.login(email.trim(), password);
    if (auth.user.role !== APP_ROLE) {
      await authApi.logout(auth.refreshToken).catch(() => undefined);
      throw new Error('This app is for households. Staff please use the web portal.');
    }
    await tokenStorage.save(auth.accessToken, auth.refreshToken);
    setUser(auth.user);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = tokenStorage.getRefreshToken();
    try {
      await unregisterPush();
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch {
      // Even if the server call fails, we still log out on this phone
    } finally {
      await tokenStorage.clear();
      setUser(null);
    }
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}