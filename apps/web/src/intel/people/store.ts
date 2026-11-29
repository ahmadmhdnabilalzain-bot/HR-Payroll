import { useSyncExternalStore } from "react";

/**
 * A tiny external store: one value, subscribers, a way back to the
 * start (tests and "reset the demo"). The people and culture modules
 * keep their own slice here, outside the demo's reducer, so that an
 * anonymous action (a pulse answer, a survey answer, a concern) never
 * passes through the audit machinery, which stamps who acted.
 */
export interface Store<S> {
  get(): S;
  set(next: S): void;
  subscribe(l: () => void): () => void;
  reset(): void;
}

export function createStore<S>(initial: () => S): Store<S> {
  let state = initial();
  const subs = new Set<() => void>();
  const emit = (): void => subs.forEach((l) => l());
  return {
    get: () => state,
    set(next) { if (next !== state) { state = next; emit(); } },
    subscribe(l) { subs.add(l); return () => { subs.delete(l); }; },
    reset() { state = initial(); emit(); },
  };
}

export const useStore = <S,>(st: Store<S>): S =>
  useSyncExternalStore(st.subscribe, st.get, st.get);
