"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";
import { getSocket } from "./realtime";

type Query = Record<string, string | number | boolean | undefined | null>;

/** GET helper with loading / error state. `reload()` refetches without flashing the loader. */
export function useFetch<T>(path: string | null, query?: Query) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(path !== null);
  const key = path + JSON.stringify(query ?? {});
  const keyRef = useRef(key);
  keyRef.current = key;

  const load = useCallback(
    async (silent: boolean) => {
      if (!path) return;
      if (!silent) setLoading(true);
      try {
        const result = await api<T>(path, { query });
        if (keyRef.current === key) {
          setData(result);
          setError(null);
        }
      } catch (e) {
        if (keyRef.current === key) setError(e instanceof Error ? e.message : "Request failed");
      } finally {
        if (keyRef.current === key) setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );

  useEffect(() => {
    load(false);
  }, [load]);

  return { data, error, loading, reload: () => load(true) };
}

/**
 * Runs `onEvent` whenever the server pushes one of the events (WebSocket).
 * Calls are debounced so a burst of events triggers a single reload.
 */
export function useLive(events: string[], onEvent: (event: string, payload: any) => void, debounceMs = 400) {
  const handler = useRef(onEvent);
  handler.current = onEvent;
  const names = events.join("|");

  useEffect(() => {
    const socket = getSocket();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const listeners = names.split("|").map((event) => {
      const fn = (payload: unknown) => {
        if (debounceMs === 0) return handler.current(event, payload);
        clearTimeout(timer);
        timer = setTimeout(() => handler.current(event, payload), debounceMs);
      };
      socket.on(event, fn);
      return [event, fn] as const;
    });
    return () => {
      clearTimeout(timer);
      listeners.forEach(([event, fn]) => socket.off(event, fn));
    };
  }, [names, debounceMs]);
}

/** Events fired when a REST resource changes: servers -> servers:created / updated / deleted */
export const changes = (...resources: string[]) =>
  resources.flatMap((r) => [`${r}:created`, `${r}:updated`, `${r}:deleted`]);