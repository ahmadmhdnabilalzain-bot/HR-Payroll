import { tenantConfig } from "../tenant/tenant";
import type { AbsenceSettings } from "./state";

/**
 * The call button's rule (24bb). The app carries no video of its own:
 * with the setting `calls.provider` on, a call opens a meeting link
 * built from the provider's base address and a random room id, and the
 * chat records who started it and when. Default off. The base address
 * is a setting; no vendor's address scheme is built in.
 */
export type CallsProvider = "off" | "meeting-link";

/** The tenant's own setting (module `messages`, key `calls.provider`),
 * else off. A session setting (Absences page) overrides it. */
export function callsProvider(s: { absenceSettings: AbsenceSettings }):
  CallsProvider {
  if (s.absenceSettings.callsProvider !== null) {
    return s.absenceSettings.callsProvider;
  }
  const v = tenantConfig().modules["messages"]?.settings["calls.provider"];
  return v === "meeting-link" ? "meeting-link" : "off";
}

/** A room id of 12 lowercase letters and digits from `bytes` (8 or more
 * random bytes). The caller draws the bytes in its click handler, so
 * the reducer and the tests stay free of a random source. */
export function roomId(bytes: ArrayLike<number>): string {
  const A = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < 12; i += 1) {
    out += A[(bytes[i % bytes.length] ?? 0) % A.length];
  }
  return out;
}

/** The meeting link: the base address, a slash, the room id. */
export function meetingUrl(base: string, room: string): string | null {
  const b = base.trim().replace(/\/+$/, "");
  if (!/^https:\/\/[^\s/]+(\/[^\s]*)?$/.test(b)) return null;
  return `${b}/${room}`;
}

/** The line the chat gets when a call starts: who, when, the link. */
export const callLine = (by: string, at: string, url: string): string =>
  `${by} started a call at ${at.slice(11, 16)}. Join: ${url}`;
