import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import type { FeatureOn } from "../feature-switch/mirror";

/**
 * UAE Pass demo: the links from an Emirates ID to a demo person. The
 * store (demo/state.tsx, slice `uaePass`) keeps only the masked form of
 * the ID, "784-****-*******-N": never the 15 digits. Whether the sign-in
 * button shows is the Feature switches setting (featureOn["uae-pass"]),
 * the one source of truth: linking is refused while it is off. No
 * network call: a demo connector, and no authority has accepted it.
 */
export interface UaePassLink {
  personId: string;
  /** Only the last digit shown: "784-****-*******-1". */
  maskedId: string;
}

export interface UaePassState {
  links: readonly UaePassLink[];
}

export interface UaePassSlice {
  uaePass: UaePassState;
}

export const UAEPASS_INITIAL: UaePassState = { links: [] };

export type UaePassRefusal = "UAEPASS_DISABLED" | "UAEPASS_ALREADY_LINKED"
  | "UAEPASS_ID_IN_USE";

export type UaePassAction = { type: "uaepass-link"; personId: string;
  maskedId: string };

export type LinkResult =
  | { ok: true; state: UaePassState }
  | { ok: false; code: UaePassRefusal };

/**
 * Links a person to a masked Emirates ID. Refused while the feature is
 * off (`on`), when the person holds a different link (no relinking), or
 * when another person holds this masked ID. The same ID for the same
 * person is a no-op. Only the last digit is compared: two IDs that end
 * in the same digit look alike here (a limit of the demo, stated on the
 * page).
 */
export function linkPerson(s: UaePassState, personId: string,
  maskedId: string, on: boolean): LinkResult {
  if (!on) return { ok: false, code: "UAEPASS_DISABLED" };
  const mine = s.links.find((l) => l.personId === personId);
  if (mine !== undefined) {
    return mine.maskedId === maskedId ? { ok: true, state: s }
      : { ok: false, code: "UAEPASS_ALREADY_LINKED" };
  }
  if (s.links.some((l) => l.maskedId === maskedId)) {
    return { ok: false, code: "UAEPASS_ID_IN_USE" };
  }
  return { ok: true, state: { ...s,
    links: [...s.links, { personId, maskedId }] } };
}

/** Pure: the next state. A refused link leaves the state as it was. */
export function reduceUaePass(s: UaePassState, a: UaePassAction,
  on: boolean): UaePassState {
  const r = linkPerson(s, a.personId, a.maskedId, on);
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

/** One audit line per link. Never the digits. */
export function uaePassAudit(_a: UaePassAction, c: AuditCtx)
  : AuditAddition | null {
  const subject = { kind: "uae-pass", id: "company",
    label: "UAE Pass demo connector" };
  return c.make("auth.uaepass-linked", "access", subject,
    `${c.who} linked a demo person to an Emirates ID (masked).`);
}
