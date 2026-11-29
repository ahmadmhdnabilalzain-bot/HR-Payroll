import { addDays, daysBetween, fils, type Fils } from "@payroll/engine";
import { AS_OF } from "./calendar";
import type { DemoCompany } from "./types";

/**
 * Dependants and allowances (docs/specs/2026-11-29-intel-pay.md,
 * section 7). A register of dependants, their visa and Emirates ID
 * dates (which join the ONE expiry feed), allowance balances worked
 * out from contract terms entered as data, and claims against them.
 * FICTIONAL people. Sponsor rules are VERIFIED in the research notes
 * (spouse, unmarried daughters, sons under 25, children with special
 * needs; a cancelled sponsor visa needs the dependants' visas
 * cancelled); school and ticket allowances are CONTRACTUAL, not
 * statutory (not found in the labour law). The demo's dates are all
 * more than 90 days away, so the Home expiry counts do not move.
 */

export type Relation = "spouse" | "son" | "daughter";

export interface Dependant {
  id: string;
  sponsorId: string;
  /** First name and relation only; never shown to a line manager. */
  name: string;
  relation: Relation;
  born: string;
  visaEndsOn: string;
  eidEndsOn: string;
  /** Masked: the full number is never held. */
  visaNumberMasked: string;
  eidNumberMasked: string;
}

const d = (id: string, sponsorId: string, name: string, relation: Relation,
  born: string, visaDays: number, eidDays: number): Dependant => ({ id,
  sponsorId, name, relation, born, visaEndsOn: addDays(AS_OF, visaDays),
  eidEndsOn: addDays(AS_OF, eidDays),
  visaNumberMasked: `DEMO-D-****${id.slice(-2)}`,
  eidNumberMasked: "784-****-*******-*" });

export const DEPENDANTS: readonly Dependant[] = [
  d("dep-01", "emp-016", "Anita", "spouse", "1988-03-02", 96, 240),
  d("dep-02", "emp-016", "Rohan", "son", "2014-06-11", 96, 410),
  d("dep-03", "emp-016", "Meera", "daughter", "2017-09-30", 130, 500),
  d("dep-04", "emp-012", "Huda", "spouse", "1985-01-19", 210, 300),
  d("dep-05", "emp-012", "Yara", "daughter", "2012-12-05", 210, 330),
  d("dep-06", "emp-026", "Rima", "spouse", "1983-07-23", 150, 150),
  d("dep-07", "emp-026", "Zaid", "son", "2015-02-14", 150, 380),
  d("dep-08", "emp-021", "Nadim", "spouse", "1981-11-02", 320, 320),
  d("dep-09", "emp-014", "Emma", "spouse", "1987-05-08", 250, 260),
];

/** Contract terms, entered as data with the clause they come from. */
export interface AllowanceTerms {
  sponsorId: string;
  clause: string;
  /** Per child, per calendar year. */
  schoolPerChild: Fils;
  /** Tickets a year for the family, and the most one ticket may cost. */
  ticketsPerYear: number;
  ticketMax: Fils;
}

const terms = (sponsorId: string, clause: string, school: number,
  tickets: number, max: number): AllowanceTerms => ({ sponsorId, clause,
  schoolPerChild: fils(BigInt(school) * 100n), ticketsPerYear: tickets,
  ticketMax: fils(BigInt(max) * 100n) });

export const ALLOWANCE_TERMS: readonly AllowanceTerms[] = [
  terms("emp-016", "Contract 7.3: school fees up to AED 18,000 a child a " +
    "year; 4 air tickets a year, up to AED 2,500 each", 18000, 4, 2500),
  terms("emp-012", "Contract 7.3: school fees up to AED 15,000 a child a " +
    "year; 3 air tickets a year, up to AED 2,200 each", 15000, 3, 2200),
  terms("emp-026", "Contract 7.3: school fees up to AED 16,000 a child a " +
    "year; 4 air tickets a year, up to AED 2,800 each", 16000, 4, 2800),
  terms("emp-021", "Contract 7.4: 2 air tickets a year, up to AED 2,000 " +
    "each; no school allowance", 0, 2, 2000),
];

export interface AllowanceClaim {
  id: string;
  sponsorId: string;
  /** The child for school fees; the family (the sponsor) for tickets. */
  depId: string | null;
  allowance: "school" | "ticket";
  amount: Fils;
  on: string;
  note: string;
}

const claim = (n: number, sponsorId: string, depId: string | null,
  allowance: "school" | "ticket", aed: number, on: string, note: string)
  : AllowanceClaim => ({ id: `ac-${String(n)}`, sponsorId, depId,
  allowance, amount: fils(BigInt(aed) * 100n), on, note });

export const DEP_SEED_CLAIMS: readonly AllowanceClaim[] = [
  claim(1, "emp-016", "dep-02", "school", 9000, "2026-09-02",
    "Term 1 fees, invoice on file"),
  claim(2, "emp-016", null, "ticket", 2300, "2026-07-10",
    "Summer flights, 1 ticket"),
  claim(3, "emp-012", "dep-05", "school", 7500, "2026-09-04",
    "Term 1 fees, invoice on file"),
];

export const FAMILY_RULES_NOTE = "Sponsor rules as read: a spouse, " +
  "unmarried daughters, sons under 25 and children with special needs; a " +
  "minimum salary of AED 4,000, or AED 3,000 with housing; a 6-month " +
  "grace period after a visa ends; and a cancelled sponsor visa needs the " +
  "dependants' visas cancelled. School and ticket allowances are " +
  "contractual, not statutory.";

export interface Balance {
  sponsorId: string;
  clause: string;
  /** One line per child for school; one for the family's tickets. */
  school: { depId: string; name: string; cap: Fils; used: Fils;
    left: Fils }[];
  tickets: { allowed: number; used: number; left: number; ticketMax: Fils;
    usedAmount: Fils };
}

/** Balances for one sponsor for the calendar year of `asOf`. */
export function balanceFor(c: DemoCompany, sponsorId: string,
  claims: readonly AllowanceClaim[], asOf: string = AS_OF): Balance | null {
  const t = ALLOWANCE_TERMS.find((x) => x.sponsorId === sponsorId);
  if (t === undefined || c.employees.every((e) => e.id !== sponsorId)) {
    return null;
  }
  const year = asOf.slice(0, 4);
  const mine = claims.filter((x) => x.sponsorId === sponsorId &&
    x.on.startsWith(year));
  const kids = DEPENDANTS.filter((x) => x.sponsorId === sponsorId &&
    x.relation !== "spouse");
  const school = kids.map((k) => {
    const used = fils(mine.filter((x) => x.allowance === "school" &&
      x.depId === k.id).reduce((n, x) => n + x.amount, 0n));
    return { depId: k.id, name: k.name, cap: t.schoolPerChild, used,
      left: fils(t.schoolPerChild > used ? t.schoolPerChild - used : 0n) };
  });
  const tix = mine.filter((x) => x.allowance === "ticket");
  const used = tix.length;
  return { sponsorId, clause: t.clause, school, tickets: {
    allowed: t.ticketsPerYear, used, left: Math.max(0, t.ticketsPerYear -
      used), ticketMax: t.ticketMax,
    usedAmount: fils(tix.reduce((n, x) => n + x.amount, 0n)) } };
}

/** Why a claim is refused, or null when it fits the balance. */
export function claimRefusal(b: Balance, allowance: "school" | "ticket",
  depId: string | null, amount: Fils): string | null {
  if (amount <= 0n) return "Enter an amount above zero.";
  if (allowance === "ticket") {
    if (b.tickets.left <= 0) return "No air ticket is left this year.";
    return amount > b.tickets.ticketMax ? "A ticket may cost at most " +
      `AED ${String(b.tickets.ticketMax / 100n)} under the contract.` : null;
  }
  const line = b.school.find((x) => x.depId === depId);
  if (line === undefined) return "Choose a child.";
  return amount > line.left ? `Only AED ${String(line.left / 100n)} is ` +
    "left for this child this year." : null;
}

export interface RenewalDue { depId: string; docKind: "visa" | "eid";
  endsOn: string; startOn: string; daysToStart: number }

/** Each document's renewal start date: its end minus the lead days. */
export function renewalsDue(c: DemoCompany, leadDays: number,
  asOf: string = AS_OF): RenewalDue[] {
  const active = new Set(c.employees.filter((e) => e.leavingDate === null)
    .map((e) => e.id));
  return DEPENDANTS.filter((x) => active.has(x.sponsorId)).flatMap((x) =>
    (["visa", "eid"] as const).map((k) => {
      const endsOn = k === "visa" ? x.visaEndsOn : x.eidEndsOn;
      const startOn = addDays(endsOn, -leadDays);
      return { depId: x.id, docKind: k, endsOn, startOn,
        daysToStart: daysBetween(asOf, startOn) };
    })).sort((a, b) => a.startOn.localeCompare(b.startOn));
}

export interface Blocker { sponsorId: string; text: string }

/** A sponsor who has left, or whose visa is cancelled, with live
 * dependants: their visas must be cancelled too. */
export function sponsorBlockers(c: DemoCompany, asOf: string = AS_OF)
  : Blocker[] {
  return c.employees.filter((e) => e.leavingDate !== null &&
    e.leavingDate <= addDays(asOf, 30)).flatMap((e) => {
    const live = DEPENDANTS.filter((x) => x.sponsorId === e.id &&
      x.visaEndsOn > e.leavingDate!);
    return live.length === 0 ? [] : [{ sponsorId: e.id,
      text: `${e.fullName} leaves on ${e.leavingDate!}. ${String(
        live.length)} dependant visa(s) are still valid and must be ` +
        "cancelled when the sponsor's is." }];
  });
}

export interface FeedEntry { id: string; kind: "residence-visa" |
  "emirates-id"; employeeId: string; holderName: string;
  numberMasked: string; expiresOn: string; sponsorName: string }

/** Rows for the ONE expiry feed: no child's name, the sponsor's only. */
export function dependantFeedEntries(c: DemoCompany): FeedEntry[] {
  const active = new Map(c.employees.filter((e) => e.leavingDate === null &&
    e.joiningDate <= AS_OF).map((e) => [e.id, e]));
  return DEPENDANTS.filter((x) => active.has(x.sponsorId)).flatMap((x) => {
    const sp = active.get(x.sponsorId)!;
    const holder = `Dependant of ${sp.fullName} (${x.relation})`;
    return [
      { id: `${x.id}-visa`, kind: "residence-visa" as const,
        employeeId: x.sponsorId, holderName: holder,
        numberMasked: x.visaNumberMasked, expiresOn: x.visaEndsOn,
        sponsorName: sp.fullName },
      { id: `${x.id}-eid`, kind: "emirates-id" as const,
        employeeId: x.sponsorId, holderName: holder,
        numberMasked: x.eidNumberMasked, expiresOn: x.eidEndsOn,
        sponsorName: sp.fullName }];
  });
}
