/**
 * Ports: everything with a side effect on the device is supplied by
 * the app entry (src/platform/*), so the pure core stays testable.
 * In tests an in-memory fake is passed instead.
 */

/** Small key-value storage (AsyncStorage on a device). */
export interface KeyValueStore {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export type BiometricResult =
  | { ok: true }
  | { ok: false; reason: "unavailable" | "not-enrolled" | "failed"
    | "cancelled" };

/** expo-local-authentication behind one function pair. */
export interface BiometricPort {
  available(): Promise<"none" | "not-enrolled" | "ready">;
  authenticate(promptText: string): Promise<BiometricResult>;
}

/** A notification as the app understands it. */
export interface PushMessage {
  id: string;
  title: string;
  body: string;
  /** A deep link (core/links.ts) opened on tap, or null. */
  link: string | null;
}

/** expo-notifications behind one interface (local demo push only). */
export interface PushPort {
  /** Asks permission; never throws, says what happened. */
  requestPermission(): Promise<"granted" | "denied">;
  /** Shows a local notification now (the demo push). */
  showLocal(m: PushMessage): Promise<void>;
  /** Calls back with the link of a tapped notification. */
  onTap(cb: (link: string | null) => void): () => void;
}

/** Opens a URL in the browser (Linking.openURL). */
export interface UrlOpener { open(url: string): Promise<void> }
