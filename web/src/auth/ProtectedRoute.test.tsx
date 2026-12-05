import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { renderWithAuth, testUser } from '../test/renderWithAuth';
import { ProtectedRoute } from './ProtectedRoute';

// A tiny app: /admin is only for admins
const routes = (
  <Routes>
    <Route path="/login" element={<p>Login page</p>} />
    <Route path="/unauthorized" element={<p>No access</p>} />
    <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
      <Route path="/admin" element={<p>Admin area</p>} />
    </Route>
  </Routes>
);

describe('ProtectedRoute', () => {
  it('sends a logged-out visitor to the login page', () => {
    renderWithAuth(routes, { route: '/admin' });
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('blocks a user with the wrong role', () => {
    renderWithAuth(routes, { route: '/admin', auth: { user: testUser('HOUSEHOLD') } });
    expect(screen.getByText('No access')).toBeInTheDocument();
  });

  it('lets an admin in', () => {
    renderWithAuth(routes, { route: '/admin', auth: { user: testUser('ADMIN') } });
    expect(screen.getByText('Admin area')).toBeInTheDocument();
  });

  it('waits while the user is still loading', () => {
    renderWithAuth(routes, { route: '/admin', auth: { loading: true } });
    expect(screen.queryByText('Login page')).not.toBeInTheDocument();
    expect(screen.queryByText('Admin area')).not.toBeInTheDocument();
  });
});