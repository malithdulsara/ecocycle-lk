import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '../auth/AuthContext';
import type { Role, User } from '../types/api';

export function testUser(role: Role = 'HOUSEHOLD'): User {
  return {
    id: 7,
    fullName: 'Kamala Silva',
    email: 'kamala@example.com',
    phone: null,
    role,
    enabled: true,
    preferredLanguage: 'en',
    createdAt: '2026-01-01T00:00:00Z',
  };
}

// Renders a component as if the app were running: with a router and a logged-in (or logged-out) user.
// No backend is called: login and logout are fake functions you can check in the test.
export function renderWithAuth(
  ui: ReactElement,
  { auth = {}, route = '/' }: { auth?: Partial<AuthContextValue>; route?: string } = {},
) {
  const value: AuthContextValue = {
    user: null,
    loading: false,
    login: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn().mockResolvedValue(undefined),
    ...auth,
  };
  const result = render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </AuthContext.Provider>,
  );
  return { ...result, auth: value };
}