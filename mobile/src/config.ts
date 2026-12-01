// The backend address comes from .env.local (EXPO_PUBLIC_API_URL).
// "localhost" does not work on a phone: it means the phone itself, not your computer.
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080/api/v1';

// "http://192.168.1.10:8080/api/v1" -> "ws://192.168.1.10:8080/ws"
export const WS_URL = API_URL.replace(/^http/, 'ws').replace(/\/api\/v1\/?$/, '/ws');