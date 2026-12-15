import { useCallback, useEffect, useState } from "react";
import type { EventsResponse } from "../types/events";

interface UseEventsResult {
  data: EventsResponse | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

/**
 * Loads the shared events snapshot from the server once per mount (or retry).
 * Gym/category/time filters run client-side in App and do not trigger refetch.
 *
 * Uses default fetch cache mode so the browser can send If-None-Match and
 * reuse a prior body on 304. Avoid cache: 'no-store' so revalidation can
 * skip downloading unchanged JSON. No device-side payload storage.
 */
export function useEvents(days = 30): UseEventsResult {
  const [data, setData] = useState<EventsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/events?days=${days}`)
      .then(async (response) => {
        // Browsers usually surface a cached 200 after a network 304; if a 304
        // with empty body is exposed (e.g. some test/runtime paths), keep data.
        if (response.status === 304) {
          return null;
        }
        if (!response.ok) throw new Error(`Failed to load events (${response.status})`);
        return response.json() as Promise<EventsResponse>;
      })
      .then((payload) => {
        if (cancelled) return;
        if (payload) setData(payload);
        setLoading(false);
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setError(err.message);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [days, attempt]);

  return { data, loading, error, retry };
}
