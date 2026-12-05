import { describe, expect, it, vi } from 'vitest';
import { distanceKm, etaMinutes, formatEta, formatLastSeen, isOffline, WS_URL } from './tracking';

describe('tracking helpers', () => {
  it('builds the WebSocket URL from the API URL', () => {
    expect(WS_URL).toMatch(/^ws(s)?:\/\/.+\/ws$/);
  });

  it('measures the distance between two points', () => {
    // Colombo Fort to Maharagama is about 13 km in a straight line
    const km = distanceKm(6.9344, 79.8428, 6.848, 79.9265);
    expect(km).toBeGreaterThan(12);
    expect(km).toBeLessThan(14);
    expect(distanceKm(6.9, 79.86, 6.9, 79.86)).toBe(0);
  });

  it('estimates minutes with road factor 1.3 at 15 km/h', () => {
    expect(etaMinutes(10)).toBe(52); // 13 km at 15 km/h = 52 min
    expect(etaMinutes(0)).toBe(0);
  });

  it.each([
    [0, 'arriving now'],
    [1, 'arriving now'],
    [23, 'about 23 min'],
    [60, 'about 1 h'],
    [75, 'about 1 h 15 min'],
  ])('formatEta(%i) -> %s', (minutes, text) => {
    expect(formatEta(minutes)).toBe(text);
  });

  it('marks a truck offline after 2 minutes without a position', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T10:00:00Z'));

    expect(isOffline(null)).toBe(true);
    expect(isOffline('2026-12-04T09:59:00Z')).toBe(false);
    expect(isOffline('2026-12-04T09:57:00Z')).toBe(true);
  });

  it('shows when a truck was last seen', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T10:00:00Z'));

    expect(formatLastSeen(null)).toBe('never');
    expect(formatLastSeen('2026-12-04T09:59:40Z')).toBe('just now');
    expect(formatLastSeen('2026-12-04T09:57:00Z')).toBe('3 min ago');
    expect(formatLastSeen('2026-12-04T07:30:00Z')).toBe('2 h ago');
  });
});