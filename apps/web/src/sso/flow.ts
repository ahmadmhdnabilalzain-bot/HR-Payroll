import { SSO_DEMO_JOINER_EMAIL, SSO_DEMO_FORMER_EMAIL,
  SSO_DEMO_STAFF_EMAIL } from "../demo/data/sso-demo";
/**
 * The pure parts of the demo single sign-on: the fictional identity
 * provider's accounts, the state value of a test, and the one decision on
 * the return step. No React, no clock, no storage: the tests read it
 * directly. Demo only: no real identity provider is ever called.
 */

export type SsoReason = "state-mismatch" | "issuer-mismatch" |
  "audience-mismatch" | "claim-mismatch" | "domain-not-allowed" |
  "not-mapped" | "disabled";

export type IdpAccountId = "mapped" | "joiner" | "disabled" | "outsider";

export interface IdpAccount {
  id: IdpAccountId;
  email: string;
}

/** Which person an e-mail maps to, and whether that person is active. */
export interface DirectoryEntry {
  personId: string;
  active: boolean;
}

/** Keyed by the lower-case work e-mail. */
export type Directory = Readonly<Record<string, DirectoryEntry>>;

export interface StaffMail {
  id: string;
  email: string;
}

/** What the identity provider returns with the account it signed in:
 * who issued it, for which app, and the claims it names the person by. */
export interface IdpToken {
  issuer: string;
  audience: string;
  claims: Readonly<Record<"email" | "upn", string>>;
}

export interface SsoAttempt {
  account: IdpAccount;
  /** The state the identity provider sent back on the return step. */
  returned: string;
  /** The state stored when the test started; "" once it has been used. */
  expected: string;
  token: IdpToken;
  /** The company's setting: the issuer and the claim that names a person. */
  issuer: string;
  claim: "email" | "upn";
  /** This app's client id: the only audience the token may carry. */
  audience: string;
  domains: readonly string[];
  directory: Directory;
}

export type SsoDecision = { ok: true; personId: string }
  | { ok: false; reason: SsoReason };

/** A state value from 16 bytes of the browser's secure random source,
 * in hex. Never a counter: a counter can be guessed. */
export function freshNonce(bytes: Uint8Array): string {
  if (bytes.length !== 16) throw new Error("SSO_NONCE_LENGTH");
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** A new state value for a test, from crypto.getRandomValues. */
export function newSsoNonce(): string {
  return freshNonce(globalThis.crypto.getRandomValues(new Uint8Array(16)));
}

/** The token the demo identity provider returns for an account. */
export function demoToken(account: IdpAccount, issuer: string,
  audience: string): IdpToken {
  return { issuer, audience, claims: { email: account.email,
    upn: account.email } };
}

export const domainOf = (email: string): string => {
  const e = email.trim().toLowerCase();
  return e.slice(e.lastIndexOf("@") + 1);
};

/** "A.example, b.example" to a clean, unique, lower-case list. */
export function parseDomains(text: string): string[] {
  const out = text.split(",").map((d) => d.trim().toLowerCase())
    .filter((d) => d !== "");
  return [...new Set(out)];
}

/**
 * The four fictional accounts at the demo identity provider, built from
 * the staff in the directory: one mapped and active, one not in the
 * directory, one mapped but disabled, one outside the allowed domains.
 */
export function idpAccounts(staff: readonly StaffMail[]): {
  accounts: IdpAccount[];
  directory: Directory;
} {
  const first = staff[0];
  const second = staff[1];
  const disabledId = second?.id ?? "";
  const accounts: IdpAccount[] = [
    { id: "mapped", email: first?.email ?? SSO_DEMO_STAFF_EMAIL },
    { id: "joiner", email: SSO_DEMO_JOINER_EMAIL },
    { id: "disabled", email: second?.email ?? SSO_DEMO_FORMER_EMAIL },
    { id: "outsider", email: "contractor@other-firm.example" },
  ];
  const directory: Record<string, DirectoryEntry> = {};
  for (const s of staff) {
    if (s.email === "") continue;
    directory[s.email.trim().toLowerCase()] = { personId: s.id,
      active: s.id !== disabledId };
  }
  return { accounts, directory };
}

/**
 * The one decision on the return step, in this order: the state must
 * match the one stored when the test started; the token must come from
 * the configured issuer and be for this app; the configured claim must
 * name the account picked; the domain must be allowed; that e-mail must
 * map to a person in the directory; that person must be active. A
 * refused attempt never names a person.
 */
export function decide(a: SsoAttempt): SsoDecision {
  if (a.expected === "" || a.returned !== a.expected) {
    return { ok: false, reason: "state-mismatch" };
  }
  if (a.token.issuer !== a.issuer) {
    return { ok: false, reason: "issuer-mismatch" };
  }
  if (a.token.audience !== a.audience) {
    return { ok: false, reason: "audience-mismatch" };
  }
  const named = a.token.claims[a.claim].trim().toLowerCase();
  if (named === "" || named !== a.account.email.trim().toLowerCase()) {
    return { ok: false, reason: "claim-mismatch" };
  }
  const allowed = a.domains.map((d) => d.trim().toLowerCase());
  if (!allowed.includes(domainOf(named))) {
    return { ok: false, reason: "domain-not-allowed" };
  }
  const entry = a.directory[named];
  if (entry === undefined) return { ok: false, reason: "not-mapped" };
  if (!entry.active) return { ok: false, reason: "disabled" };
  return { ok: true, personId: entry.personId };
}

