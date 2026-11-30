import { describe, expect, it } from "vitest";
import {
  biometricGate, DEFAULT_SETTINGS, loadSettings, saveSettings,
  SETTINGS_KEY, type Settings,
} from "./settings";
import type { BiometricPort, BiometricResult, KeyValueStore }
  from "./ports";

function store(initial?: string): KeyValueStore {
  const m = new Map<string, string>();
  if (initial !== undefined) m.set(SETTINGS_KEY, initial);
  return {
    get: async (k) => m.get(k) ?? null,
    set: async (k, v) => { m.set(k, v); },
    remove: async (k) => { m.delete(k); },
  };
}

function bio(
  avail: "none" | "not-enrolled" | "ready",
  result: BiometricResult,
): BiometricPort & { prompts: string[] } {
  const prompts: string[] = [];
  return {
    prompts,
    available: async () => avail,
    authenticate: async (p) => { prompts.push(p); return result; },
  };
}

const on: Settings = { ...DEFAULT_SETTINGS, biometric: true };

describe("settings storage", () => {
  it("returns defaults when nothing is stored", async () => {
    expect(await loadSettings(store())).toEqual(
      { settings: DEFAULT_SETTINGS, invalid: [] });
  });

  it("round-trips a saved value", async () => {
    const s = store();
    const v: Settings = { biometric: true, hideAmounts: true,
      locale: "ar", reduceMotion: true };
    await saveSettings(s, v);
    expect(await loadSettings(s)).toEqual({ settings: v, invalid: [] });
  });

  it("falls back per field and says so", async () => {
    const r = await loadSettings(store(JSON.stringify({
      biometric: "yes", locale: "fr", hideAmounts: true,
    })));
    expect(r.settings).toEqual({ ...DEFAULT_SETTINGS,
      hideAmounts: true });
    expect(r.invalid).toEqual(["biometric", "locale"]);
  });

  it("falls back wholesale on corrupt JSON", async () => {
    const r = await loadSettings(store("{oops"));
    expect(r).toEqual({ settings: DEFAULT_SETTINGS, invalid: ["*"] });
  });
});

describe("biometricGate", () => {
  it("skips when the setting is off", async () => {
    const p = bio("ready", { ok: true });
    expect(await biometricGate(DEFAULT_SETTINGS, p, "Unlock"))
      .toBe("skipped");
    expect(p.prompts).toEqual([]);
  });

  it("skips when hardware is unavailable", async () => {
    for (const a of ["none", "not-enrolled"] as const) {
      expect(await biometricGate(on, bio(a, { ok: true }), "x"))
        .toBe("skipped");
    }
  });

  it("unlocks on success and passes the prompt", async () => {
    const p = bio("ready", { ok: true });
    expect(await biometricGate(on, p, "Unlock")).toBe("unlocked");
    expect(p.prompts).toEqual(["Unlock"]);
  });

  it("stays locked on failure or cancel", async () => {
    const r = { ok: false, reason: "cancelled" } as const;
    expect(await biometricGate(on, bio("ready", r), "x"))
      .toBe("locked");
  });
});
