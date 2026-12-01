import { useEffect, useState } from 'react';

// Re-renders the screen every few seconds (e.g. to update "sent 8 s ago")
export function useTick(everyMs: number) {
  const [, setNow] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
}