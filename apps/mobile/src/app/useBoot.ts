import { useCallback, useEffect, useState } from "react";
import type { BiometricPort, KeyValueStore } from "../core/ports";
import { biometricGate, loadSettings, type Settings } from "../core/settings";
import { createT } from "../i18n/t";

export type Gate = "checking" | "locked" | "open";

export interface Boot {
  /** null until the saved settings have been read. */
  settings: Settings | null;
  setSettings(s: Settings): void;
  /** Saved fields that held bad values (defaults were used). */
  invalid: readonly string[];
  gate: Gate;
  retryGate(): void;
}

/** Loads settings, then runs the biometric gate if the setting is on. */
export function useBoot(store: KeyValueStore, bio: BiometricPort): Boot {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [invalid, setInvalid] = useState<readonly string[]>([]);
  const [gate, setGate] = useState<Gate>("checking");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    loadSettings(store).then((r) => {
      if (!alive) return;
      if (r.invalid.length > 0) {
        console.warn("saved settings had bad values", r.invalid);
      }
      setInvalid(r.invalid);
      setSettings(r.settings);
    }, (e: unknown) => {
      console.warn("settings could not be read", e);
      setInvalid(["*"]);
      setSettings({ biometric: false, hideAmounts: false, locale: "en",
        reduceMotion: null });
    });
    return () => { alive = false; };
  }, [store]);

  useEffect(() => {
    if (settings === null) return;
    let alive = true;
    const prompt = createT(settings.locale)("gate.prompt");
    biometricGate(settings, bio, prompt).then((g) => {
      if (alive) setGate(g === "locked" ? "locked" : "open");
    }, (e: unknown) => {
      console.warn("biometric gate failed", e);
      if (alive) setGate("locked");
    });
    return () => { alive = false; };
    // Only the first load and an explicit retry run the gate; later
    // setting changes (language, hide amounts) must not re-lock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings === null, attempt, bio]);

  const retryGate = useCallback(() => {
    setGate("checking");
    setAttempt((n) => n + 1);
  }, []);
  return { settings, setSettings, invalid, gate, retryGate };
}
