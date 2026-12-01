import { createHmac } from "node:crypto";
import {
  emiratesIdDigits,
  maskEmiratesId,
  type UaePassErrorCode,
  type UaePassSettings,
} from "@payroll/contract";

export { maskEmiratesId };

/**
 * UAE Pass demo connector. Pure functions and an in-process identity
 * double: this module makes NO network call and never imports the real
 * OIDC client. Fictional data only.
 */

/** A person's link: the salted hash of their Emirates ID, or none. */
export interface PersonLink {
  personId: string;
  emiratesIdHash: string | null;
}

/**
 * HMAC-SHA256 of the 15 digits, keyed by a server-held secret. The ID
 * space is small and structured, so a bare salted hash is not enough.
 * The plaintext is never stored.
 */
export function hashEmiratesId(digits: string, salt: string): string {
  return createHmac("sha256", salt).update(digits).digest("hex");
}

export interface LinkAudit {
  action: "uaepass.linked";
  personId: string;
  at: string;
}

export interface LinkOptions {
  salt: string;
  settings: UaePassSettings;
  now: Date;
}

export type LinkOutcome =
  | { ok: true; people: PersonLink[]; masked: string; audit: LinkAudit }
  | { ok: false; code: UaePassErrorCode };

/** The person whose link holds this Emirates ID, or null. */
export function findPersonByEmiratesId(people: readonly PersonLink[],
  emiratesId: string, salt: string): string | null {
  const digits = emiratesIdDigits(emiratesId);
  if (digits === null) return null;
  const hash = hashEmiratesId(digits, salt);
  return people.find((p) => p.emiratesIdHash === hash)?.personId ?? null;
}

/**
 * Links a person to an Emirates ID. Refuses while the switch is off, for
 * a malformed ID, when the person already holds a different link (no
 * relinking to another identity), or when another person holds this ID.
 * Re-linking the same ID to the same person is accepted (no change).
 */
export function linkByEmiratesId(people: readonly PersonLink[],
  emiratesId: string, personId: string, opts: LinkOptions): LinkOutcome {
  if (!opts.settings.enabled) return { ok: false, code: "UAEPASS_DISABLED" };
  const digits = emiratesIdDigits(emiratesId);
  if (digits === null) return { ok: false, code: "UAEPASS_ID_INVALID" };
  const masked = maskEmiratesId(digits);
  if (masked === null) return { ok: false, code: "UAEPASS_ID_INVALID" };
  const hash = hashEmiratesId(digits, opts.salt);
  const mine = people.find((p) => p.personId === personId);
  if (mine !== undefined && mine.emiratesIdHash !== null &&
    mine.emiratesIdHash !== hash) {
    return { ok: false, code: "UAEPASS_ALREADY_LINKED" };
  }
  const holder = people.find((p) => p.emiratesIdHash === hash);
  if (holder !== undefined && holder.personId !== personId) {
    return { ok: false, code: "UAEPASS_ID_IN_USE" };
  }
  const next = mine === undefined
    ? [...people, { personId, emiratesIdHash: hash }]
    : people.map((p) => p.personId === personId
      ? { personId, emiratesIdHash: hash } : p);
  return { ok: true, people: next, masked,
    audit: { action: "uaepass.linked", personId,
      at: opts.now.toISOString() } };
}

/** What the demo provider returns once a sign-in completes. */
export interface DemoIdentity {
  subject: string;
  emiratesIdMasked?: string;
  email: string;
}

/** The narrow seam a sign-in flow needs; no network behind it. */
export interface IdentityProvider {
  authorize(state: string): string;
  complete(code: string): DemoIdentity;
}

export interface DemoCall {
  op: "authorize" | "complete";
  arg: string;
}

/** A fictional identity for every code, numbered in order of arrival. */
export class DemoIdentityProvider implements IdentityProvider {
  private readonly subjects = new Map<string, DemoIdentity>();
  private readonly history: DemoCall[] = [];

  /** Every call made, in order (for tests and the audit trail). */
  get calls(): readonly DemoCall[] {
    return this.history;
  }

  authorize(state: string): string {
    this.history.push({ op: "authorize", arg: state });
    return `/demo/uae-pass/authorize?state=${encodeURIComponent(state)}`;
  }

  complete(code: string): DemoIdentity {
    this.history.push({ op: "complete", arg: code });
    const known = this.subjects.get(code);
    if (known !== undefined) return known;
    const n = this.subjects.size + 1;
    const identity: DemoIdentity = {
      subject: `demo-subject-${n}`,
      emiratesIdMasked: "784-****-*******-1",
      email: `demo-user-${n}@example.test`,
    };
    this.subjects.set(code, identity);
    return identity;
  }
}
