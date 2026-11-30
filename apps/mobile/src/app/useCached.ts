import { useCallback, useEffect, useState } from "react";
import { useApp } from "./AppContext";

export type Loaded<T> =
  | { status: "loading" }
  | { status: "error"; error: Error; reload(): void }
  | { status: "ready"; data: T; offline: boolean; reload(): void };

/**
 * Loads through the offline cache: live data when the API answers,
 * the saved copy (offline: true) when it does not, an error when
 * there is neither. `key` must include the person and the query.
 */
export function useCached<T>(
  key: string,
  loader: () => Promise<T>,
): Loaded<T> {
  const { cache } = useApp();
  const [state, setState] = useState<Loaded<T>>({ status: "loading" });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  useEffect(() => {
    let alive = true;
    setState({ status: "loading" });
    cache.readThrough(key, loader).then(
      (r) => {
        if (alive) {
          setState({ status: "ready", data: r.data,
            offline: r.source === "cache", reload });
        }
      },
      (e: unknown) => {
        if (alive) {
          const error = e instanceof Error ? e : new Error(String(e));
          setState({ status: "error", error, reload });
        }
      },
    );
    return () => { alive = false; };
    // The loader is rebuilt every render; the key names its inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cache, key, tick, reload]);
  return state;
}
