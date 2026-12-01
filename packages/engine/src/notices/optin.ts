import { addressWhy } from "./address";
import type { NcChannelId, NcCode, NcConsentState } from "./types";

/**
 * The opt-in rules for one person and one connector. Only the person
 * may turn their own connector on or off (HR cannot), after a
 * confirmation that repeats the last four characters of their address.
 * Plain inputs only: the web keeps the log, the engine keeps the rules.
 */
export interface NcOptinInput {
  /** Who acts, and who the connector is for. */
  by: string;
  employee: string;
  channel: NcChannelId;
  address: string;
  /** The company's switch. */
  companyOn: boolean;
  /** The person's state on this connector now. */
  state: NcConsentState;
}

export function whyNotOptin(i: NcOptinInput): NcCode | null {
  if (!i.companyOn) return "NC_OFF";
  if (i.by !== i.employee) return "NC_NOT_YOURS";
  if (i.state === "on" || i.state === "pending") return "NC_ALREADY_ON";
  return addressWhy(i.channel, i.address);
}

export interface NcConfirmInput {
  by: string;
  employee: string;
  state: NcConsentState;
  /** The address the person gave at opt-in. */
  address: string;
  channel: NcChannelId;
  /** What the person typed back. */
  typed: string;
  version: string;
  currentVersion: string;
}

/** The last four characters typed must end the address as theirs does. */
export function confirmMatches(address: string, typed: string): boolean {
  const a = address.replace(/[\s-]/g, "").toUpperCase();
  return typed.trim().toUpperCase() === a.slice(-4);
}

export function whyNotConfirm(i: NcConfirmInput): NcCode | null {
  if (i.by !== i.employee) return "NC_NOT_YOURS";
  if (i.state !== "pending") return "NC_NOT_PENDING";
  if (i.version !== i.currentVersion) return "NC_CONSENT_VERSION";
  return confirmMatches(i.address, i.typed) ? null : "NC_CONFIRM_MISMATCH";
}

export function whyNotOptout(by: string, employee: string,
  state: NcConsentState): NcCode | null {
  if (by !== employee) return "NC_NOT_YOURS";
  return state === "on" || state === "pending" ? null : "NC_NOT_OPTED_IN";
}
