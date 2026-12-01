import { SSO_DEMO_FORMER_EMAIL, SSO_DEMO_JOINER_EMAIL, SSO_DEMO_STAFF_EMAIL }
  from "../demo/data/sso-demo";
/**
 * The pure parts of the demo single sign-on: the fictional identity
 * provider's accounts and the one decision on the return step. No React,
 * no clock, no storage: the tests read it directly. Demo only: no real
 * identity provider is ever called.
 */

export type SsoReason = "state-mismatch" | "domain-not-allowed" |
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

export interface SsoAttempt {
  account: IdpAccount;
  /** The state the identity provider sent back on the return step. */
  returned: string;
  /** The state the sign-in started with. */
  expected: string;
  domains: readonly string[];
  directory: Directory;
}

export type SsoDecision = { ok: true; personId: string }
  | { ok: false; reason: SsoReason };

/** A fresh state value for the attempt numbered `seq`. */
export const nonceFor = (seq: number): string => `state-${seq}`;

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
 * match what the sign-in started with; the domain must be allowed; the
 * e-mail must map to a person in the directory; that person must be
 * active. A refused attempt never names a person.
 */
export function decide(a: SsoAttempt): SsoDecision {
  if (a.expected === "" || a.returned !== a.expected) {
    return { ok: false, reason: "state-mismatch" };
  }
  const allowed = a.domains.map((d) => d.trim().toLowerCase());
  if (!allowed.includes(domainOf(a.account.email))) {
    return { ok: false, reason: "domain-not-allowed" };
  }
  const entry = a.directory[a.account.email.trim().toLowerCase()];
  if (entry === undefined) return { ok: false, reason: "not-mapped" };
  if (!entry.active) return { ok: false, reason: "disabled" };
  return { ok: true, personId: entry.personId };
}
