import type { BiometricPort, KeyValueStore } from "./ports";
import type { Locale } from "./views";

export interface Settings {
  biometric: boolean;
  hideAmounts: boolean;
  locale: Locale;
  /** null follows the device setting. */
  reduceMotion: boolean | null;
}

export const SETTINGS_KEY = "mubinflow.settings";

export const DEFAULT_SETTINGS: Settings = {
  biometric: false,
  hideAmounts: false,
  locale: "en",
  reduceMotion: null,
};

export interface LoadedSettings {
  settings: Settings;
  /** Fields that held bad values and fell back to defaults. */
  invalid: string[];
}

const bool = (v: unknown): v is boolean => typeof v === "boolean";

function validate(raw: unknown): LoadedSettings {
  const o = (typeof raw === "object" && raw !== null
    ? raw : {}) as Record<string, unknown>;
  const s: Settings = { ...DEFAULT_SETTINGS };
  const invalid: string[] = [];
  const pick = (name: keyof Settings, ok: boolean, set: () => void) => {
    if (!(name in o)) return;
    if (ok) set(); else invalid.push(name);
  };
  pick("biometric", bool(o["biometric"]),
    () => { s.biometric = o["biometric"] as boolean; });
  pick("hideAmounts", bool(o["hideAmounts"]),
    () => { s.hideAmounts = o["hideAmounts"] as boolean; });
  pick("locale", o["locale"] === "en" || o["locale"] === "ar",
    () => { s.locale = o["locale"] as Locale; });
  pick("reduceMotion", o["reduceMotion"] === null
    || bool(o["reduceMotion"]),
    () => { s.reduceMotion = o["reduceMotion"] as boolean | null; });
  return { settings: s, invalid };
}

export async function loadSettings(
  store: KeyValueStore,
): Promise<LoadedSettings> {
  const raw = await store.get(SETTINGS_KEY);
  if (raw === null) return { settings: { ...DEFAULT_SETTINGS },
    invalid: [] };
  try {
    return validate(JSON.parse(raw));
  } catch {
    return { settings: { ...DEFAULT_SETTINGS }, invalid: ["*"] };
  }
}

export async function saveSettings(
  store: KeyValueStore,
  s: Settings,
): Promise<void> {
  await store.set(SETTINGS_KEY, JSON.stringify(s));
}

export type GateResult = "unlocked" | "locked" | "skipped";

/** Off, or no usable hardware: skipped. Otherwise ask the device. */
export async function biometricGate(
  settings: Settings,
  port: BiometricPort,
  promptText: string,
): Promise<GateResult> {
  if (!settings.biometric) return "skipped";
  if ((await port.available()) !== "ready") return "skipped";
  const r = await port.authenticate(promptText);
  return r.ok ? "unlocked" : "locked";
}
