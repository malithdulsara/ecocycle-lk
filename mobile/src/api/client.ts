import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { tokenStorage } from '@/auth/tokenStorage';
import { API_URL } from '@/config';
import type { ApiResponse, AuthResponse } from '@/types/api';

// One Axios instance for the whole app (the same idea as the web portal)
export const api = axios.create({
  baseURL: API_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

// 1) Add the access token to every request
api.interceptors.request.use((config) => {
  const token = tokenStorage.getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// The login screen is shown again when the refresh token has also expired
let onSessionExpired: () => void = () => undefined;
export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

// 2) When the access token has expired (401), get a new one with the refresh token and try again
let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) {
    throw new Error('No refresh token');
  }
  // Plain axios (not "api") so this call does not go through these interceptors
  const response = await axios.post<ApiResponse<AuthResponse>>(`${API_URL}/auth/refresh`, { refreshToken });
  const { accessToken, refreshToken: newRefreshToken } = response.data.data;
  await tokenStorage.save(accessToken, newRefreshToken);
  return accessToken;
}

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryConfig | undefined;
    const isAuthCall = original?.url?.startsWith('/auth/');

    if (error.response?.status === 401 && original && !original._retry && !isAuthCall) {
      original._retry = true;
      try {
        // If many requests fail at the same time, refresh only once
        refreshPromise ??= refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
        const newToken = await refreshPromise;
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch {
        await tokenStorage.clear();
        onSessionExpired();
      }
    }
    throw error;
  },
);

// Reads the "message" from our backend's error response
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as Partial<ApiResponse<unknown>> | undefined;
    // Validation errors come as { field: "message" }. Show the first one.
    if (body?.data && typeof body.data === 'object') {
      const firstFieldError = Object.values(body.data as Record<string, unknown>)[0];
      if (typeof firstFieldError === 'string') {
        return firstFieldError;
      }
    }
    if (body?.message) {
      return body.message;
    }
    if (!error.response) {
      return `Cannot reach the server at ${API_URL}. Is the backend running and is the phone on the same Wi-Fi?`;
    }
  } else if (error instanceof Error) {
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}

// Full address of an uploaded photo
export function fileUrl(fileName: string): string {
  return `${API_URL}/files/${fileName}`;
}