import type { AnalyticsFilters } from '../types/analytics';
import { todayIso } from './schedule';

// yyyy-mm-dd of a local date
export function isoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function daysAgoIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return isoDate(date);
}

export interface DatePreset {
  label: string;
  range: () => { from: string; to: string };
}

export const DATE_PRESETS: DatePreset[] = [
  { label: '7 days', range: () => ({ from: daysAgoIso(6), to: todayIso() }) },
  { label: '30 days', range: () => ({ from: daysAgoIso(29), to: todayIso() }) },
  { label: '90 days', range: () => ({ from: daysAgoIso(89), to: todayIso() }) },
  {
    label: 'This month',
    range: () => {
      const now = new Date();
      return { from: isoDate(new Date(now.getFullYear(), now.getMonth(), 1)), to: todayIso() };
    },
  },
  {
    label: 'Last month',
    range: () => {
      const now = new Date();
      return {
        from: isoDate(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
        to: isoDate(new Date(now.getFullYear(), now.getMonth(), 0)),
      };
    },
  },
];

// The filters when the page opens: last 30 days, everything
export function defaultFilters(): AnalyticsFilters {
  return { from: daysAgoIso(29), to: todayIso(), councilId: '', wardId: '', wasteTypeId: '', truckId: '' };
}

const numberFormat = new Intl.NumberFormat('en-LK', { maximumFractionDigits: 1 });

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

// 850 kg, 12.4 t
export function formatKg(kg: number): string {
  if (Math.abs(kg) >= 1000) {
    return `${numberFormat.format(kg / 1000)} t`;
  }
  return `${numberFormat.format(kg)} kg`;
}

export function formatPercent(value: number | null): string {
  return value === null ? '–' : `${numberFormat.format(value)}%`;
}

// 2026-11-05 -> "5 Nov"
export function shortDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

// Chart colours (brand green first)
export const CHART_COLORS = {
  primary: '#059669',
  secondary: '#94a3b8',
  accent: '#f2462e',
  blue: '#2563eb',
  amber: '#d97706',
};