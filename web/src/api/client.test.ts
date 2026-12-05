import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';
import { getErrorMessage } from './client';

// Builds the same error Axios throws when the backend answers with an error status
function backendError(status: number, data: unknown): AxiosError {
  const response = { status, data, statusText: '', headers: {}, config: { headers: new AxiosHeaders() } } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, response);
}

describe('getErrorMessage', () => {
  it('shows the first validation error', () => {
    const error = backendError(400, {
      success: false,
      message: 'Validation failed',
      data: { email: 'Email is not valid', password: 'Password is required' },
    });
    expect(getErrorMessage(error)).toBe('Email is not valid');
  });

  it('shows the backend message', () => {
    const error = backendError(401, { success: false, message: 'Invalid email or password', data: null });
    expect(getErrorMessage(error)).toBe('Invalid email or password');
  });

  it('explains when the backend is not running', () => {
    expect(getErrorMessage(new AxiosError('Network Error', 'ERR_NETWORK'))).toBe(
      'Cannot reach the server. Is the backend running?',
    );
  });

  it('has a friendly message for anything else', () => {
    expect(getErrorMessage(new Error('boom'))).toBe('Something went wrong. Please try again.');
  });
});