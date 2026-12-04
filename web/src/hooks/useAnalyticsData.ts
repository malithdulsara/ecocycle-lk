import { useState } from 'react';
import type { AnalyticsFilters } from '../types/analytics';
import { useApiData } from './useApiData';

// Loads one analytics section once, for the filters the tab was opened with.
// The page gives each tab a new "key" when a filter changes, so the tab opens again and reloads.
export function useAnalyticsData<T>(load: (filters: AnalyticsFilters) => Promise<T>, filters: AnalyticsFilters) {
  const [loader] = useState(() => () => load(filters));
  return useApiData<T | null>(loader, null);
}