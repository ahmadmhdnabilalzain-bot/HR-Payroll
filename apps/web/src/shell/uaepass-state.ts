import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import type { FeatureOn } from "../feature-switch/mirror";

/**
 * UAE Pass demo: the links from a full Emirates ID to a demo person. The
 * store (demo/state.tsx, slice `uaePass`) keeps a SHA-256 hash of the
 * whole ID, never the digits and never a part of them. The person is the
 * one whose link holds the hash of the ID the demo identity provider
 * returns: nobody picks a person. Whether the sign-in button shows is the
 * Feature switches setting (featureOn["uae-pass"]); linking is refused
 * while it is off. No network call: a demo connector, and no authority
 * has accepted it.
 */
export interface UaePassLink {
  personId: string;
  /** SHA-256 (hex) of the full 15-digit ID. */
  idHash: string;
}

export interface UaePassState {
  links: readonly UaePassLink[];
}

export interface UaePassSlice {
  uaePass: UaePassState;
}

/** The demo identity provider's one fictional identity (15 digits). */
export const DEMO_UAEPASS_ID = "784199012345671";
/** SHA-256 of DEMO_UAEPASS_ID, precomputed (tests check it). */
export const DEMO_UAEPASS_HASH =
  "499562996f92d368e6b3162aa05c3188821b3fcedcd8c169b8c1b76345c78cd7";

/** The demo link: the one fictional identity is the employee persona's. */
export const demoUaePass = (personId: string): UaePassState =>
  ({ links: [{ personId, idHash: DEMO_UAEPASS_HASH }] });

/** The slice with the demo link seeded to `personId` (a demo start). */
export function seedUaePass<S extends UaePassSlice>(s: S,
  personId: string): S {
  return { ...s, uaePass: demoUaePass(personId) };
}

export const UAEPASS_INITIAL: UaePassState = { links: [] };

export type UaePassRefusal = "UAEPASS_DISABLED" | "UAEPASS_ALREADY_LINKED"
  | "UAEPASS_ID_IN_USE";

export type UaePassAction = { type: "uaepass-link"; personId: string;
  idHash: string };

export type LinkResult =
  | { ok: true; state: UaePassState }
  | { ok: false; code: UaePassRefusal };

/**
 * Links a person to the hash of a full Emirates ID. Refused while the
 * feature is off (`on`), when the person holds a different link (no
 * relinking), or when another person holds this hash. The same ID for
 * the same person is a no-op. The comparison is the whole hash.
 */
export function linkPerson(s: UaePassState, personId: string,
  idHash: string, on: boolean): LinkResult {
  if (!on) return { ok: false, code: "UAEPASS_DISABLED" };
  const mine = s.links.find((l) => l.personId === personId);
  if (mine !== undefined) {
    return mine.idHash === idHash ? { ok: true, state: s }
      : { ok: false, code: "UAEPASS_ALREADY_LINKED" };
  }
  if (s.links.some((l) => l.idHash === idHash)) {
    return { ok: false, code: "UAEPASS_ID_IN_USE" };
  }
  return { ok: true, state: { ...s,
    links: [...s.links, { personId, idHash }] } };
}

/** Pure: the next state. A refused link leaves the state as it was. */
export function reduceUaePass(s: UaePassState, a: UaePassAction,
  on: boolean): UaePassState {
  const r = linkPerson(s, a.personId, a.idHash, on);
  return r.ok ? r.state : s;
}

/**
 * The slice's reducer: the uaePass key of the demo store. The switch is
 * read from the feature slice (featureOn); with none, it is off.
 */
export function reduceUaePassSlice<S extends UaePassSlice & {
  featureOn?: FeatureOn }>(s: S, a: UaePassAction): S {
  const on = s.featureOn?.["uae-pass"] === true;
  const next = reduceUaePass(s.uaePass, a, on);
  return next === s.uaePass ? s : { ...s, uaePass: next };
}

/**
 * The person the identity is linked to, or null. Null when no link holds
 * the hash, and when the linked person is leaving (`leavers`): a leaver
 * cannot sign in this way. The caller gives one plain refusal for both.
 */
export function personForIdentity(s: UaePassState, idHash: string,
  leavers: readonly string[]): string | null {
  const link = s.links.find((l) => l.idHash === idHash);
  if (link === undefined || leavers.includes(link.personId)) return null;
  return link.personId;
}

/** The 15 digits of an Emirates ID (dashed or plain), or null. */
export function normaliseEmiratesId(input: string): string | null {
  const text = input.trim();
  const dashed = /^784-\d{4}-\d{7}-\d$/.test(text);
  if (!dashed && !/^784\d{12}$/.test(text)) return null;
  return text.replace(/-/g, "");
}

/**
 * SHA-256 (hex) of the whole Emirates ID, or null when this browser has
 * no secure hashing (a page that is not secure). Asynchronous: the browser
 * hashes in the background.
 */
export async function emiratesIdHash(digits: string): Promise<string | null> {
  const subtle = globalThis.crypto?.subtle;
  const id = normaliseEmiratesId(digits);
  if (subtle === undefined || id === null) return null;
  const bytes = await subtle.digest("SHA-256",
    new TextEncoder().encode(id));
  return Array.from(new Uint8Array(bytes),
    (b) => b.toString(16).padStart(2, "0")).join("");
}

/** One audit line per link. Never the digits, never the hash. */
export function uaePassAudit(_a: UaePassAction, c: AuditCtx)
  : AuditAddition | null {
  const subject = { kind: "uae-pass", id: "company",
    label: "UAE Pass demo connector" };
  return c.make("auth.uaepass-linked", "access", subject,
    `${c.who} linked a demo person to an Emirates ID (hashed).`);
}
