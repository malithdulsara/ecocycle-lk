import { describe, expect, it, vi } from 'vitest';
import { addDaysIso, formatDayHeading, formatTime, formatTimeRange, todayIso } from './schedule';

describe('formatTime', () => {
  it.each([
    ['08:00:00', '8:00 AM'],
    ['00:30:00', '12:30 AM'],
    ['12:00:00', '12:00 PM'],
    ['17:05:00', '5:05 PM'],
  ])('%s -> %s', (time, expected) => {
    expect(formatTime(time)).toBe(expected);
  });

  it('formats a range', () => {
    expect(formatTimeRange('07:00:00', '10:30:00')).toBe('7:00 AM - 10:30 AM');
  });
});

describe('dates', () => {
  it('uses the local date, not UTC', () => {
    // 11:30 pm on 31 Dec in local time
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 31, 23, 30));

    expect(todayIso()).toBe('2026-12-31');
    expect(addDaysIso(1)).toBe('2027-01-01');
  });

  it('says Today and Tomorrow', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 4, 10, 0));

    expect(formatDayHeading('2026-12-04')).toBe('Today');
    expect(formatDayHeading('2026-12-05')).toBe('Tomorrow');
    // Node versions differ on the comma, so allow both
    expect(formatDayHeading('2026-12-08')).toMatch(/^Tuesday,? 8 December$/);
  });
});