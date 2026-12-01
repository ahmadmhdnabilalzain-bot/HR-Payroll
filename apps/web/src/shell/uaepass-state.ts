import { useEffect, useState } from "react";

/**
 * UAE Pass demo: the Setup switch and the links from an Emirates ID to
 * a demo person. The reducer is pure. Only a salted SHA-256 hash of the
 * 15 digits is kept, never the digits. No network call: a demo connector.
 * Kept per browser (a convenience); see the notes in Setup.
 */
export const UAEPASS_KEY = "uaepassDemo";
const CHANGE = "uaepass-change";
/** Fictional salt for the demo (the API demo uses its own). */
export const DEMO_SALT = "demo-uaepass-salt-v1";

export interface UaePassLink {
  personId: string;
  hash: string;
}

export interface UaePassAudit {
  action: "uaepass.switched" | "uaepass.linked";
  personId: string | null;
  enabled: boolean | null;
  on: string;
}

export interface UaePassState {
  enabled: boolean;
  links: readonly UaePassLink[];
  audit: readonly UaePassAudit[];
}

export const UAEPASS_INITIAL: UaePassState =
  { enabled: false, links: [], audit: [] };

export type UaePassRefusal = "UAEPASS_DISABLED" | "UAEPASS_ALREADY_LINKED"
  | "UAEPASS_ID_IN_USE";

export type UaePassAction =
  | { type: "set-enabled"; enabled: boolean; on: string }
  | { type: "link"; personId: string; hash: string; on: string };

export type LinkResult =
  | { ok: true; state: UaePassState }
  | { ok: false; code: UaePassRefusal };

/**
 * Links a person to the hash of an Emirates ID. Refused while the switch
 * is off, when the person holds a different link (no relinking), or when
 * another person holds this ID. The same ID for the same person is a no-op.
 */
export function linkPerson(s: UaePassState, personId: string, hash: string,
  on: string): LinkResult {
  if (!s.enabled) return { ok: false, code: "UAEPASS_DISABLED" };
  const mine = s.links.find((l) => l.personId === personId);
  if (mine !== undefined) {
    return mine.hash === hash ? { ok: true, state: s }
      : { ok: false, code: "UAEPASS_ALREADY_LINKED" };
  }
  if (s.links.some((l) => l.hash === hash)) {
    return { ok: false, code: "UAEPASS_ID_IN_USE" };
  }
  return { ok: true, state: { ...s,
    links: [...s.links, { personId, hash }],
    audit: [...s.audit, { action: "uaepass.linked", personId,
      enabled: null, on }] } };
}

/** Pure: the next state. A refused link leaves the state as it was. */
export function reduceUaePass(s: UaePassState,
  a: UaePassAction): UaePassState {
  if (a.type === "set-enabled") {
    if (a.enabled === s.enabled) return s;
    return { ...s, enabled: a.enabled,
      audit: [...s.audit, { action: "uaepass.switched", personId: null,
        enabled: a.enabled, on: a.on }] };
  }
  const r = linkPerson(s, a.personId, a.hash, a.on);
  return r.ok ? r.state : s;
}

/** The 15 digits of an Emirates ID (dashed or plain), or null. */
export function normaliseEmiratesId(input: string): string | null {
  const text = input.trim();
  const dashed = /^784-\d{4}-\d{7}-\d$/.test(text);
  if (!dashed && !/^784\d{12}$/.test(text)) return null;
  return text.replace(/-/g, "");
}

/** Only the last digit shown: "784-****-*******-1". */
export function maskedEmiratesId(digits: string): string {
  return `784-****-*******-${digits.slice(-1)}`;
}

/** Salted SHA-256 hex of the digits, as the API demo computes it. */
export async function hashEmiratesId(digits: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${DEMO_SALT}:${digits}`);
  const hash = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)]
    .map((b) => b.toString(16).padStart(2, "0")).join("");
}

const isLink = (v: unknown): v is UaePassLink =>
  typeof v === "object" && v !== null &&
  typeof (v as UaePassLink).personId === "string" &&
  typeof (v as UaePassLink).hash === "string";

/** The stored state, or the default (switch off) when none is usable. */
export function readUaePass(): UaePassState {
  try {
    const raw = localStorage.getItem(UAEPASS_KEY);
    if (raw === null) return UAEPASS_INITIAL;
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return UAEPASS_INITIAL;
    const o = v as Partial<UaePassState>;
    return { enabled: o.enabled === true,
      links: Array.isArray(o.links) ? o.links.filter(isLink) : [],
      audit: Array.isArray(o.audit) ? o.audit : [] };
  } catch {
    return UAEPASS_INITIAL;
  }
}

/** Keeps the state; blocked storage means it lasts this page only. */
export function writeUaePass(s: UaePassState): void {
  try {
    localStorage.setItem(UAEPASS_KEY, JSON.stringify(s));
  } catch {
    // Blocked storage: the change holds until the page is reloaded.
  }
  window.dispatchEvent(new Event(CHANGE));
}

/** Applies an action to what is stored now, and keeps the result. */
export function dispatchUaePass(a: UaePassAction): UaePassState {
  const next = reduceUaePass(readUaePass(), a);
  writeUaePass(next);
  return next;
}

/** The stored state, kept in step with every change on this page. */
export function useUaePass(): UaePassState {
  const [s, setS] = useState<UaePassState>(readUaePass);
  useEffect(() => {
    const again = (): void => setS(readUaePass());
    window.addEventListener(CHANGE, again);
    return () => window.removeEventListener(CHANGE, again);
  }, []);
  return s;
}
