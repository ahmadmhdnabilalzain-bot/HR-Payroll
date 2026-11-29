import type { OpsEvent } from "../../demo/intel-ops-state";
import { daysBetweenIso, type Ctx } from "./source";

/**
 * The contractor misclassification shield (spec idea 10). It lists
 * factual signals from the company's own records that an arrangement
 * might look like employment, each with its basis, as a PROMPT for HR
 * and legal to review. It never says a person is, or is not, an
 * employee: that is not a conclusion this app can reach, and the
 * UAE test is a legal register row marked NOT FOUND (L15).
 *
 * Contractors are their own dataset: never in the payroll roster,
 * never in a headcount.
 */
export type SignalId = "fixed-hours" | "company-email" | "same-invoice" |
  "long-tenure" | "exclusivity";

export interface Signal { id: SignalId; label: string; basis: string }

export type ReviewState = "open" | "booked" | "declined";

export interface ContractorRow {
  id: string;
  name: string;
  work: string;
  startedOn: string;
  months: number;
  signals: Signal[];
  /** Out of how many signals the shield looks for. */
  of: number;
  invoices: { month: string; amount: bigint }[];
  state: ReviewState;
  reason: string | null;
  /** True at or above the number of signals the page leads with. */
  prompt: boolean;
}

export const SIGNAL_COUNT = 5;
/** The page leads with arrangements showing at least this many. */
export const PROMPT_AT = 3;
/** Identical invoices in a row that count as "recurring". */
const SAME_RUN = 3;

const monthsBetween = (a: string, b: string): number =>
  Math.floor(daysBetweenIso(a, b) / 30.4375);

/** The longest run of equal consecutive invoice amounts. */
export function longestSame(xs: readonly bigint[]): number {
  let best = 0;
  let run = 0;
  xs.forEach((x, i) => {
    run = i > 0 && xs[i - 1] === x ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

function stateOf(log: readonly OpsEvent[], id: string)
  : { state: ReviewState; reason: string | null } {
  let out: { state: ReviewState; reason: string | null } = { state: "open",
    reason: null };
  for (const e of log) {
    if (e.kind === "ct-prompt" && e.contractorId === id) {
      out = { state: "booked", reason: null };
    } else if (e.kind === "ct-decline" && e.contractorId === id) {
      out = { state: "declined", reason: e.reason };
    }
  }
  return out;
}

export function contractorRows(c: Ctx): ContractorRow[] {
  const v = c.viewer;
  if (v.role !== "hr" && v.role !== "gm") return [];
  return c.d.intelOps.contractors.map((k) => {
    const months = monthsBetween(k.startedOn, c.asOf);
    const amounts = k.invoices.map((i) => i.amount as bigint);
    const run = longestSame(amounts);
    const signals: Signal[] = [];
    if (k.fixedHours) signals.push({ id: "fixed-hours",
      label: "Fixed hours are recorded",
      basis: "Set working hours are on the contractor's record." });
    if (k.companyEmail) signals.push({ id: "company-email",
      label: "A company email address was issued",
      basis: "The company's own mailbox is in use." });
    if (run >= SAME_RUN) signals.push({ id: "same-invoice",
      label: "The same invoice every month",
      basis: `${String(run)} invoices in a row for the same amount.` });
    if (months >= c.set.tenureMonths) signals.push({ id: "long-tenure",
      label: "A long engagement",
      basis: `${String(months)} months since ${k.startedOn}; the ` +
        `company's threshold is ${String(c.set.tenureMonths)}.` });
    if (k.exclusivity) signals.push({ id: "exclusivity",
      label: "An exclusivity clause is on file",
      basis: "The contract asks the contractor to work for this " +
        "company only." });
    const st = stateOf(c.s.ops.log, k.id);
    return { id: k.id, name: k.name, work: k.work, startedOn: k.startedOn,
      months, signals, of: SIGNAL_COUNT,
      invoices: k.invoices.map((i) => ({ month: i.month,
        amount: i.amount as bigint })), state: st.state, reason: st.reason,
      prompt: signals.length >= PROMPT_AT };
  }).sort((a, b) => b.signals.length - a.signals.length ||
    a.id.localeCompare(b.id));
}
