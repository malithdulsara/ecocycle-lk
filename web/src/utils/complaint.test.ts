import { describe, expect, it, vi } from 'vitest';
import { describeSla, isClosed } from './complaint';

describe('describeSla', () => {
  const now = new Date('2026-12-04T10:00:00Z');

  it.each([
    ['2026-12-04T10:20:00Z', 'Due in 20 min'],
    ['2026-12-04T15:00:00Z', 'Due in 5 h'],
    ['2026-12-05T10:00:00Z', 'Due in 1 day'],
    ['2026-12-05T16:00:00Z', 'Due in 1 day 6 h'],
    ['2026-12-07T10:00:00Z', 'Due in 3 days'],
  ])('deadline %s -> "%s"', (deadline, text) => {
    vi.useFakeTimers();
    vi.setSystemTime(now);

    expect(describeSla(deadline)).toEqual({ text, overdue: false });
  });

  it('says how late an overdue complaint is', () => {
    vi.useFakeTimers();
    vi.setSystemTime(now);

    expect(describeSla('2026-12-03T08:00:00Z')).toEqual({ text: 'Overdue by 1 day 2 h', overdue: true });
  });
});

describe('isClosed', () => {
  it('is true only for resolved and rejected', () => {
    expect(isClosed('RESOLVED')).toBe(true);
    expect(isClosed('REJECTED')).toBe(true);
    expect(isClosed('OPEN')).toBe(false);
    expect(isClosed('IN_PROGRESS')).toBe(false);
  });
});