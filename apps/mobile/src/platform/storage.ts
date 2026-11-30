import AsyncStorage from "@react-native-async-storage/async-storage";
import type { KeyValueStore } from "../core/ports";

export interface AppStore extends KeyValueStore {
  /** True once AsyncStorage failed and memory is used instead. */
  degraded(): boolean;
}

/**
 * AsyncStorage as a KeyValueStore. If AsyncStorage throws, the store
 * falls back to memory for the rest of the session: it logs a warning
 * and calls `onDegraded` so the app can show it (never silent).
 */
export function createAppStore(onDegraded: (e: unknown) => void): AppStore {
  const memory = new Map<string, string>();
  let down = false;

  const fail = (e: unknown): void => {
    if (down) return;
    down = true;
    console.warn("AsyncStorage failed; using memory for this session", e);
    onDegraded(e);
  };

  async function attempt<T>(
    real: () => Promise<T>,
    mem: () => T,
  ): Promise<T> {
    if (down) return mem();
    try {
      return await real();
    } catch (e) {
      fail(e);
      return mem();
    }
  }

  return {
    degraded: () => down,
    get: (key) => attempt(
      () => AsyncStorage.getItem(key),
      () => memory.get(key) ?? null,
    ),
    set: (key, value) => attempt(
      () => AsyncStorage.setItem(key, value),
      () => { memory.set(key, value); },
    ),
    remove: (key) => attempt(
      () => AsyncStorage.removeItem(key),
      () => { memory.delete(key); },
    ),
  };
}
