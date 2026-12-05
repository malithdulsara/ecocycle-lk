import { describe, expect, it, vi } from 'vitest';
import { DATE_PRESETS, defaultFilters, formatKg, formatPercent, shortDate } from './analytics';

describe('analytics formatters', () => {
  it('switches from kg to tonnes at 1000 kg', () => {
    expect(formatKg(850)).toBe('850 kg');
    expect(formatKg(12_400)).toBe('12.4 t');
  });

  it('shows a dash when there is no percentage', () => {
    expect(formatPercent(null)).toBe('–');
    expect(formatPercent(87.25)).toBe('87.3%');
  });

  it('shortens dates', () => {
    expect(shortDate('2026-11-05')).toBe('5 Nov');
  });
});

describe('date presets', () => {
  const range = (label: string) => DATE_PRESETS.find((preset) => preset.label === label)!.range();

  it('counts today as one of the days', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 4, 9, 0));

    expect(range('7 days')).toEqual({ from: '2026-11-28', to: '2026-12-04' });
    expect(defaultFilters()).toMatchObject({ from: '2026-11-05', to: '2026-12-04', wardId: '' });
  });

  it('knows how long last month was', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 2, 15)); // 15 March 2026

    expect(range('Last month')).toEqual({ from: '2026-02-01', to: '2026-02-28' });
    expect(range('This month')).toEqual({ from: '2026-03-01', to: '2026-03-15' });
  });
});