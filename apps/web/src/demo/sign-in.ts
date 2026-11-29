import type { DemoData } from "./data/types";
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
 * story) stays in memory: signing out keeps it, a reload starts it again.
 */
export const SIGNED_IN_KEY = "signedIn";

export const PERSONA_ROLES: readonly Role[] =
  ["hr", "gm", "it", "manager", "employee"];

/** Who is signed in: the role, and the person when not the persona. */
export interface SignedIn {
  role: Role;
  /** An employee who is not the employee persona, else null. */
  meId: string | null;
  /** The chairman: the General manager's view, read only, as one
   * board (shell/CompanyStatus.tsx). No sixth role. */
  readOnly?: boolean;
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

/** The stored word as a sign-in, or null (unknown, or none). */
export function parseSignedIn(v: string | null,
  staff: readonly string[]): SignedIn | null {
  if (v === null || v === "") return null;
  if (v === CHAIRMAN.word) return { role: "gm", meId: null, readOnly: true };
  if (isRole(v)) return { role: v, meId: null };
  return staff.includes(v) ? { role: "employee", meId: v } : null;
}

export function storedWord(s: SignedIn): string {
  return s.readOnly === true ? CHAIRMAN.word : s.meId ?? s.role;
}

export function readSignedIn(staff: readonly string[]): SignedIn | null {
  try {
    return parseSignedIn(localStorage.getItem(SIGNED_IN_KEY), staff);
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

export function withMe(d: DemoData, meId: string | null): DemoData {
  if (meId === null || meId === d.people.personas().employeeId) return d;
  const byMe = seen.get(d) ?? new Map<string, DemoData>();
  seen.set(d, byMe);
  const hit = byMe.get(meId);
  if (hit !== undefined) return hit;
  const p = { ...d.people.personas(), employeeId: meId };
  const view: DemoData = { ...d,
    people: { ...d.people, personas: () => p } };
  byMe.set(meId, view);
  baseOf.set(view, d);
  return view;
}

/** "Demo: switch to Khalid Al Nuaimi, General manager": the words of
 * every in-page shortcut that changes who is signed in. */
export function switchLabel(d: DemoData, role: Role): string {
  const e = d.employee(personaOf(d, role));
  return `Demo: switch to ${e.name.en}, ${e.role.en}`;
}
