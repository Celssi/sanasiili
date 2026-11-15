'use client';

import { useEffect, useState } from 'react';

/** Current time that refreshes now and then, so fading progress updates. */
export function useNow(refreshMs = 60 * 60 * 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), refreshMs);
    return () => window.clearInterval(timer);
  }, [refreshMs]);
  return now;
}
