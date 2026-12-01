/**
 * The company switch for the mobile-code step, read by the sign-in
 * screen. Off by default. Kept in localStorage (the demo has no server
 * for it yet); every read and write is guarded, so a blocked storage
 * means the switch stays off.
 */
import { useSyncExternalStore } from "react";

export const SMS_SWITCH_KEY = "smsSignInCode";

const listeners = new Set<() => void>();

export function readSmsEnabled(): boolean {
  try {
    return globalThis.localStorage?.getItem(SMS_SWITCH_KEY) === "on";
  } catch {
    return false;
  }
}

export function writeSmsEnabled(on: boolean): void {
  try {
    globalThis.localStorage?.setItem(SMS_SWITCH_KEY, on ? "on" : "off");
  } catch {
    // Blocked storage: the switch simply does not stick.
  }
  listeners.forEach((l) => l());
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => { listeners.delete(onChange); };
}

/** Whether the mobile-code step is on; updates when the switch moves. */
export function useSmsEnabled(): boolean {
  return useSyncExternalStore(subscribe, readSmsEnabled, () => false);
}
