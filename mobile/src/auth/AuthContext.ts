import { createContext } from 'react';
import type { User } from '@/types/api';

export interface AuthContextValue {
  user: User | null;
  loading: boolean; // true while the saved login is being checked
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);