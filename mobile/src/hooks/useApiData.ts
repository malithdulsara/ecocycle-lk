import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '@/api/client';

// Loads data from the API when the screen opens.
// reload() loads it again (e.g. after saving), refresh() does the same for "pull down to refresh".
// "load" must not change on every render: pass a function from an api file, or wrap it in useCallback.
export function useApiData<T>(load: () => Promise<T>, initialValue: T) {
  const [data, setData] = useState<T>(initialValue);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true; // ignore the answer if the screen was closed before it arrived
    load()
      .then((result) => {
        if (active) {
          setData(result);
          setError(null);
        }
      })
      .catch((e: unknown) => {
        if (active) {
          setError(getErrorMessage(e));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      });
    return () => {
      active = false;
    };
  }, [load, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const refresh = useCallback(() => {
    setRefreshing(true);
    setVersion((v) => v + 1);
  }, []);

  return { data, setData, loading, refreshing, error, reload, refresh };
}