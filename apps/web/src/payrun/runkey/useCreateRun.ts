import { useRef, useState } from "react";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { nextKey, requestBody } from "./key";

/**
 * Starts a pay run for a period, once. The guard is a ref held until the
 * next microtask, so two calls in the same tick (a double click) make
 * one request, and the button is disabled while it is held. The key is
 * the derived one for the period's attempt, so a retry sends the same
 * key and the reducer absorbs it (created, repeat, exists, conflict).
 */
export function useCreateRun() {
  const { data, state, dispatch } = useDemo();
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const start = (period: string): boolean => {
    if (busy.current) return false;
    busy.current = true;
    setPending(true);
    dispatch({ type: "runkey-create", period,
      body: requestBody(period), key: nextKey(state.runKey, period),
      by: personFor(data, state.role), on: data.people.asOf });
    queueMicrotask(() => {
      busy.current = false;
      setPending(false);
    });
    return true;
  };
  return { start, pending, last: state.runKey.last };
}
