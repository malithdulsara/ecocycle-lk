import { useCallback, useRef } from 'react';
import { useFocusEffect } from 'expo-router';

// Calls reload() when the user comes back to this screen (not the first time it opens),
// e.g. after adding a pickup request on another screen.
export function useReloadOnFocus(reload: () => void) {
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reload();
    }, [reload]),
  );
}