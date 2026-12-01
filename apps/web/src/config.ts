export type ApiMode = "mock" | "http";

export interface AppConfig {
  apiMode: ApiMode;
  /** Base URL of the HTTP API, e.g. "" (same origin) or "/api". */
  apiBase: string;
}

/**
 * The demo build: the offline mock that the demo, the tests and the
 * goldens run on (VITE_API_MODE unset or "mock"). Demo connectors show
 * their on-screen panels only here.
 */
export function isDemoBuild(
  env: Record<string, string | undefined> =
    import.meta.env as Record<string, string | undefined>,
): boolean {
  return readConfig(env).apiMode === "mock";
}

/** Reads the Vite env once; an unknown mode fails loudly. */
export function readConfig(
  env: Record<string, string | undefined>,
): AppConfig {
  const raw = env["VITE_API_MODE"] ?? "mock";
  // `live` is the plain word for `http`: the real transport.
  const mode = raw === "live" ? "http" : raw;
  if (mode !== "mock" && mode !== "http") {
    throw new Error(`CONFIG_API_MODE: unknown VITE_API_MODE "${raw}"`);
  }
  return { apiMode: mode, apiBase: env["VITE_API_BASE"] ?? "" };
}
