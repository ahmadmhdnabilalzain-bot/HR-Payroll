import type { GrantId } from "../nav/seats";
import { stampNow } from "../signoff/helpers";
import type { DemoData } from "./data/types";
import { seatRole } from "./seats";
import type { Role } from "./state";

/**
 * Demo sign-in: who is using the product. No password: picking a
 * person sets the role AND the identity. The five personas each stand
 * for one role; "Other staff" are employees of the line manager's team
 * (so their requests reach a person someone can sign in as).
 *
 * Kept in localStorage under `signedIn`, beside the opening's "seen":
 * a role word for a persona ("hr", "gm", "it", "manager", "employee")
 * or a person id for one of the other staff. The e2e config seeds
 * `signedIn=hr` so every spec starts signed in as HR. Demo state (the
 * story) stays in the tab (demo/persist.ts, sessionStorage): signing out
 * and a reload keep it; "Reset the demo story" or `?reset=1` clears it.
 */
export const SIGNED_IN_KEY = "signedIn";

/** The stored prefix of a support sign-in: "support:<seatId>". */
export const SUPPORT_WORD = "support:";

export const PERSONA_ROLES: readonly Role[] =
  ["hr", "gm", "it", "manager", "employee"];

/** The role a support seat is stamped with. Employee is the least
 * privileged base role: every HR, GM and IT allow-list refuses it. A
 * support seat is told apart by its supportId, never by a role. */
export const SUPPORT_BASE_ROLE: Role = "employee";

/** Who is signed in: the role, and the person when not the persona. */
export interface SignedIn {
  role: Role;
  /** An employee who is not the employee persona, else null. */
  meId: string | null;
  /** The chairman: the General manager's view, read only, as one
   * board (shell/CompanyStatus.tsx). No sixth role. */
  readOnly?: boolean;
  /** Seat grants held on top of the role (nav/seats.ts). */
  grants?: readonly GrantId[];
  /** A support seat's id (security review, B1): the role is the
   * least-privileged base role (SUPPORT_BASE_ROLE), and the route guard
   * judges every path by that seat alone. */
  supportId?: string;
}

/** A fictional chairman, not on the payroll (matches no seeded name). */
export const CHAIRMAN = {
  word: "chairman",
  name: { en: "Dr. Sultan Al Owais", ar: "د. سلطان العويس" },
  job: { en: "Chairman", ar: "رئيس مجلس الإدارة" },
} as const;

const isRole = (v: string): v is Role =>
  (PERSONA_ROLES as readonly string[]).includes(v);

/** Up to three of the line manager's other reports, by name. */
export function otherStaff(d: DemoData): string[] {
  const p = d.people.personas();
  return d.people.people().filter((x) => x.approverId === p.managerId &&
    x.id !== p.employeeId && x.status === "active")
    .sort((a, b) => a.name.en.localeCompare(b.name.en))
    .slice(0, 3).map((x) => x.id);
}

/** People who are leaving the company, so that the leaver can sign in
 * and sign their own settlement document (owner answer 24ck). Left out
 * of this list: anyone already among the other staff. */
export function leaversToSignIn(d: DemoData): string[] {
  const staff = new Set(otherStaff(d));
  return d.moves.leavers().map((l) => l.employeeId)
    .filter((id) => !staff.has(id) && d.people.person(id) !== null);
}

/** Everyone who may sign in as themselves, not as a persona. */
export const signInStaff = (d: DemoData): string[] =>
  [...otherStaff(d), ...leaversToSignIn(d)];

/** The stored word as a sign-in, or null (unknown, or none). `seats`
 * maps a person id to the grants they hold (demo/seats.ts). */
export function parseSignedIn(v: string | null,
  staff: readonly string[],
  seats: Readonly<Record<string, readonly GrantId[]>> = {})
  : SignedIn | null {
  if (v === null || v === "") return null;
  if (v.startsWith(SUPPORT_WORD)) {
    // The seat id is not checked here: an unknown seat is refused by the
    // route guard (nav/support-route-guard.ts), never by this reader.
    const supportId = v.slice(SUPPORT_WORD.length);
    // Never a privileged role (security review, B1): the seat is the
    // least-privileged base role, and supportId marks it as support.
    return supportId === "" ? null
      : { role: SUPPORT_BASE_ROLE, meId: null, supportId };
  }
  if (v === CHAIRMAN.word) {
    return { role: "gm", meId: null, readOnly: true,
      grants: ["chairman_readonly"] };
  }
  if (isRole(v)) return { role: v, meId: null };
  const held = seats[v];
  if (held !== undefined) {
    return { role: seatRole(held), meId: v, grants: held };
  }
  return staff.includes(v) ? { role: "employee", meId: v } : null;
}

export function storedWord(s: SignedIn): string {
  if (s.supportId !== undefined) return SUPPORT_WORD + s.supportId;
  return s.readOnly === true ? CHAIRMAN.word : s.meId ?? s.role;
}

/**
 * The demo clock as epoch ms, for the support route guard (the same
 * clock the Support access page reads, signoff/helpers.ts stampNow).
 * Date.parse of that ISO stamp; this is the only conversion, demo side.
 */
export const supportNowMs = (d: DemoData): number =>
  Date.parse(stampNow(d));

export function readSignedIn(staff: readonly string[],
  seats: Readonly<Record<string, readonly GrantId[]>> = {})
  : SignedIn | null {
  try {
    return parseSignedIn(localStorage.getItem(SIGNED_IN_KEY), staff, seats);
  } catch {
    return null;
  }
}

export function writeSignedIn(s: SignedIn | null): void {
  try {
    if (s === null) localStorage.removeItem(SIGNED_IN_KEY);
    else localStorage.setItem(SIGNED_IN_KEY, storedWord(s));
  } catch {
    // Blocked storage: the sign-in lasts until the page is reloaded.
  }
}

/**
 * The data as the signed-in person sees it: when one of the other staff
 * signs in, the employee persona is that person, so every "me" (own
 * payslip, requests, the audit actor) is them. Cached per data object.
 */
const seen = new WeakMap<DemoData, Map<string, DemoData>>();
const baseOf = new WeakMap<DemoData, DemoData>();

/** A view laid over `from` (a hold, say) keeps the same base, so the
 * personas are still read from the data nobody signed in over. */
export function keepBase(view: DemoData, from: DemoData): void {
  baseOf.set(view, baseOf.get(from) ?? from);
}

/** The persona a role stands for in the story (Jose for "employee"),
 * whoever is signed in: the switch-person lists name these. */
export function personaOf(d: DemoData, role: Role): string {
  const p = (baseOf.get(d) ?? d).people.personas();
  switch (role) {
    case "hr": return p.hrId;
    case "gm": return p.gmId;
    case "manager": return p.managerId;
    case "employee": return p.employeeId;
    case "it": return p.itId;
  }
}

export function withMe(d: DemoData, meId: string | null,
  asManager = false): DemoData {
  if (meId === null || (meId === d.people.personas().employeeId &&
    !asManager)) return d;
  const byMe = seen.get(d) ?? new Map<string, DemoData>();
  seen.set(d, byMe);
  const key = asManager ? `${meId}|manager` : meId;
  const hit = byMe.get(key);
  if (hit !== undefined) return hit;
  // A branch manager is the team manager of their own branch: the
  // manager persona is them, so their team and approvals are theirs.
  const p = { ...d.people.personas(), employeeId: meId,
    ...(asManager ? { managerId: meId } : {}) };
  const view: DemoData = { ...d,
    people: { ...d.people, personas: () => p } };
  byMe.set(key, view);
  baseOf.set(view, d);
  return view;
}

/** "Demo: switch to Khalid Al Nuaimi, General manager": the words of
 * every in-page shortcut that changes who is signed in. */
export function switchLabel(d: DemoData, role: Role): string {
  const e = d.employee(personaOf(d, role));
  return `Demo: switch to ${e.name.en}, ${e.role.en}`;
}
