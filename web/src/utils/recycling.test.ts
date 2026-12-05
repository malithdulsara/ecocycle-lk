import { describe, expect, it } from 'vitest';
import { formatKg, formatMultiplier, formatPoints, getSavedCentreId, saveCentreId } from './recycling';

describe('recycling formatters', () => {
  it('adds thousand separators to points', () => {
    expect(formatPoints(1234)).toBe('1,234');
    expect(formatPoints(0)).toBe('0');
  });

  it('shows at most 2 decimals for kg', () => {
    expect(formatKg(2.5)).toBe('2.5 kg');
    expect(formatKg(60)).toBe('60 kg');
    expect(formatKg(1.23456)).toBe('1.23 kg');
  });

  it('shows the campaign multiplier', () => {
    expect(formatMultiplier(2)).toBe('x2');
    expect(formatMultiplier(1.5)).toBe('x1.5');
  });
});

describe('saved centre', () => {
  it('is empty at first, then remembers the centre', () => {
    expect(getSavedCentreId()).toBeNull();
    saveCentreId(4);
    expect(getSavedCentreId()).toBe(4);
  });
});