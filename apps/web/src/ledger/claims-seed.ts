import { fils } from "@payroll/engine";
import type { ClaimFields } from "../demo/asks-state";

/**
 * Three expense claims from before anyone acts in the demo, so the
 * ledger's claim screens are not empty (the Expense accounts screen's
 * "Claims to the ledger" card and the Journals page). All of it is
 * fictional: the people are the demo's Operations team, the merchants
 * are invented, and the department head (emp-016) decided each claim.
 * The claim's own fields are the expense claim's (`ClaimFields`, the
 * same shape a person fills on the claim form).
 *
 * What it shows, one claim per category, each on its own account:
 * - CLM-S1, a client lunch (Client entertainment, 6510): signed off on
 *   16 Sep and repaid with the September salary file on 28 Sep. Its two
 *   journals are history from before the demo's ledger began: they are
 *   listed and open on the Journals page, and are kept out of every
 *   total (the trial balance, the statements, the tax workings), like
 *   Payables' and Purchase's seeded rows.
 * - CLM-S2, a taxi (Taxi and local transport, 6630): signed off on 22
 *   Oct and waiting to be booked. Booking is a step in the ledger's own
 *   log (`claim-book`); nothing waits in the approvals inbox, so HR's
 *   "Waiting for a decision" and the General manager's To-dos are as
 *   before.
 * - CLM-S3, office supplies (Office supplies, 6670): declined on 8 Oct
 *   with a reason; it posts nothing.
 *
 * Dates sit before the demo clock (27 Oct 2026).
 */
export type SeedClaimState = "posted" | "waiting" | "declined";

export interface SeedClaim {
  id: string;
  reference: string;
  employeeId: string;
  claim: ClaimFields;
  state: SeedClaimState;
  submittedOn: string;
  /** The manager who signed the claim off or declined it. */
  decidedBy: string;
  decidedOn: string;
  /** Why it was declined; empty otherwise. */
  reason: string;
  /** The same reason in Arabic (the seed's own text, both languages). */
  reasonAr: string;
  /** The day it was repaid with a salary file, or null. */
  paidOn: string | null;
}

const HEAD = "emp-016";

export const SEED_CLAIMS: readonly SeedClaim[] = [
  { id: "clm-s1", reference: "CLM-S1", employeeId: "emp-018",
    claim: { kind: "Client lunch, Saffron Terrace", date: "2026-09-14",
      amount: fils(48_600n), vat: fils(2_314n),
      note: "Lunch with a supplier's account team after the site visit." },
    state: "posted", submittedOn: "2026-09-15", decidedBy: HEAD,
    decidedOn: "2026-09-16", reason: "", reasonAr: "", paidOn: "2026-09-28" },
  { id: "clm-s2", reference: "CLM-S2", employeeId: "emp-019",
    claim: { kind: "Taxi and parking, Blue Falcon Cabs",
      date: "2026-10-19", amount: fils(18_500n),
      note: "Taxi to the branch audit visit and back." },
    state: "waiting", submittedOn: "2026-10-20", decidedBy: HEAD,
    decidedOn: "2026-10-22", reason: "", reasonAr: "", paidOn: null },
  { id: "clm-s3", reference: "CLM-S3", employeeId: "emp-020",
    claim: { kind: "Office supplies, Paper Dune Stationers",
      date: "2026-10-06", amount: fils(23_900n), vat: fils(1_138n),
      note: "Desk organisers for the operations floor." },
    state: "declined", submittedOn: "2026-10-06", decidedBy: HEAD,
    decidedOn: "2026-10-08",
    reason: "Ordered through a purchase request instead.",
    reasonAr: "طُلبت عبر طلب شراء بدلًا من ذلك.", paidOn: null },
];

/** The id the ledger knows a seeded claim by once it is booked. */
export const seedClaimId = (id: string): string => `seed:${id}`;

/** The seeded claims that wait to be booked. */
export const SEED_WAITING: ReadonlySet<string> = new Set(SEED_CLAIMS
  .filter((c) => c.state === "waiting").map((c) => c.id));
