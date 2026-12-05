import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { renderWithAuth, testUser } from '../test/renderWithAuth';
import { LoginPage } from './LoginPage';

const routes = (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/" element={<p>Dashboard</p>} />
  </Routes>
);

async function fillAndSubmit(email: string, password: string) {
  await userEvent.type(screen.getByLabelText('Email'), email);
  await userEvent.type(screen.getByLabelText('Password'), password);
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('LoginPage', () => {
  it('logs in and opens the dashboard', async () => {
    const { auth } = renderWithAuth(routes, { route: '/login' });

    await fillAndSubmit('admin@ecocycle.lk', 'Admin@12345');

    expect(auth.login).toHaveBeenCalledWith('admin@ecocycle.lk', 'Admin@12345');
    expect(await screen.findByText('Dashboard')).toBeInTheDocument();
  });

  it('shows the error from the backend', async () => {
    const response = {
      status: 401,
      data: { success: false, message: 'Invalid email or password', data: null },
      statusText: '',
      headers: {},
      config: { headers: new AxiosHeaders() },
    } as AxiosResponse;
    const login = vi.fn().mockRejectedValue(new AxiosError('401', 'ERR_BAD_REQUEST', undefined, undefined, response));
    renderWithAuth(routes, { route: '/login', auth: { login } });

    await fillAndSubmit('admin@ecocycle.lk', 'wrong');

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });

  it('can show the password', async () => {
    renderWithAuth(routes, { route: '/login' });
    const password = screen.getByLabelText('Password');
    expect(password).toHaveAttribute('type', 'password');

    await userEvent.click(screen.getByRole('button', { name: 'Show password' }));

    expect(password).toHaveAttribute('type', 'text');
  });

  it('skips the form when already logged in', () => {
    renderWithAuth(routes, { route: '/login', auth: { user: testUser('ADMIN') } });
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });
});