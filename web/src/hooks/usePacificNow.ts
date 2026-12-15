import { useEffect, useState } from "react";

/** Tick every 30s so the now-line stays close to Pacific wall time. */
export function usePacificNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return now;
}
