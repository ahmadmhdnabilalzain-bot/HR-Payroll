import { readConfig, type AppConfig } from "../config";
import type { ApiClient, ApiMethod } from "./client";
import { memoryAuth } from "./auth-memory";
import { mockOptionsFromUrl } from "./mock/options";
import { createApi } from "./select";
import { API_METHODS } from "./routes-map";

/**
 * The API client the app mounts at its root (main.tsx). `VITE_API_MODE`
 * picks it: unset or `mock` is the offline mock (the demo, the tests
 * and the goldens); `http` (or `live`) is the real transport.
 *
 * In mock mode nothing is built until the first call, and no screen
 * calls the client yet, so the demo behaves exactly as before; only
 * the session reminder's `logout` reaches it (a no-op in the mock).
 */
export interface BootOptions {
  env: Record<string, string | undefined>;
  /** The address query (`?mock-fail=`, `?mock-seed=` and so on). */
  search: string;
  /** The wall clock as an ISO instant; supplied by main.tsx. */
  clock: () => string;
}

export function bootConfig(env: BootOptions["env"]): AppConfig {
  return readConfig(env);
}

/** Builds the client on the first call, so mock mode costs nothing. */
export function lazyApi(make: () => ApiClient): ApiClient {
  let real: ApiClient | null = null;
  const get = (): ApiClient => (real ??= make());
  return Object.fromEntries(API_METHODS.map((m: ApiMethod) => [m,
    (...args: unknown[]) =>
      (get()[m] as (...a: unknown[]) => unknown)(...args)])) as
    unknown as ApiClient;
}

export function bootApi(o: BootOptions): ApiClient {
  const cfg = bootConfig(o.env);
  return lazyApi(() => createApi(cfg, memoryAuth(),
    mockOptionsFromUrl(o.search, o.clock().slice(0, 10)), o.clock));
}
