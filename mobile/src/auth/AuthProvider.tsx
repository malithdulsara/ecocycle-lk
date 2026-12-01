import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi } from '@/api/authApi';
import { setSessionExpiredHandler } from '@/api/client';
import { unregisterPush } from '@/notifications/push';
import { stopTracking } from '@/tracking/routeTracking';
import type { User } from '@/types/api';
import { AuthContext } from './AuthContext';
import { tokenStorage } from './tokenStorage';

// Households and drivers use this app. Other staff use the web portal.
const APP_ROLES = new Set(['HOUSEHOLD', 'DRIVER']);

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
          const me = await authApi.getMe();
          if (APP_ROLES.has(me.role)) {
            setUser(me);
          } else {
            await tokenStorage.clear();
          }
        }
      })
      .catch(() => tokenStorage.clear())
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const auth = await authApi.login(email.trim(), password);
    if (!APP_ROLES.has(auth.user.role)) {
      await authApi.logout(auth.refreshToken).catch(() => undefined);
      throw new Error('This app is for households and drivers. Other staff please use the web portal.');
    }
    await tokenStorage.save(auth.accessToken, auth.refreshToken);
    setUser(auth.user);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = tokenStorage.getRefreshToken();
    try {
      await stopTracking();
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