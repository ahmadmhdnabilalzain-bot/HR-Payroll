import { fils, mulDiv, type Fils } from "@payroll/engine";
import { AS_OF } from "./calendar";
import type { DemoCompany } from "./types";
import {
  CLAWBACK_BPS,
  commissionPlan,
  type CommissionStatement,
} from "./wpe-commission";

/**
 * Commission hold-back (docs/specs/2026-11-29-intel-pay.md, section 3).
 * An OVERLAY on the commission statements: the statement's commission,
 * clawback and to-pay figures are not touched. A share of what is to
 * pay is "held until clients pay", per sales line, and is released on
 * sign-off. The sales lines are SAMPLE records (FICTIONAL clients) that
 * add up to each person's booked sales; in the real product the paid
 * status comes by connector from the CRM or invoicing system, and the
 * demo records "client paid" by hand, with a date.
 */

export interface SalesLine {
  id: string;
  employeeId: string;
  client: string;
  invoice: string;
  amount: Fils;
  invoicedOn: string;
  dueOn: string;
  /** A client payment already recorded in the data (by hand). */
  seedPaidOn: string | null;
  /** This line's share of the statement's commission, whole fils. */
  commission: Fils;
}

const CLIENTS: readonly string[] = ["Al Waha Trading", "Sahara Logistics",
  "Marina Foods", "Gulf Dunes Contracting", "Najm Retail Group",
  "Oasis Medical", "Khaleej Packaging", "Falcon Hospitality"];

/** The line weights, in percent: the last takes the remainder. */
const WEIGHTS: readonly (readonly bigint[])[] = [[40n, 30n, 20n, 10n],
  [50n, 30n, 20n], [35n, 35n, 30n]];

/** Splits a whole amount by weights, remainder to the largest share. */
export function splitByWeights(total: Fils, weights: readonly bigint[])
  : Fils[] {
  const sum = weights.reduce((n, w) => n + w, 0n);
  const parts = weights.map((w) => (total * w) / sum);
  let left = total - parts.reduce((n, p) => n + p, 0n);
  const order = weights.map((w, i) => [w, i] as const)
    .sort((a, b) => (a[0] === b[0] ? a[1] - b[1] : Number(b[0] - a[0])));
  for (let k = 0; left > 0n; k = (k + 1) % order.length) {
    parts[order[k]![1]] = parts[order[k]![1]]! + 1n;
    left -= 1n;
  }
  return parts.map((p) => fils(p));
}

const stamp = (n: number): string =>
  `2026-${n <= 3 ? "09" : "10"}-${String(n <= 3 ? 20 + n : 4 + n * 3)
    .padStart(2, "0")}`;

/** The sample sales lines of every statement; they add up exactly. */
export function salesLines(c: DemoCompany): SalesLine[] {
  const plan = commissionPlan(c);
  return plan.statements.flatMap((st, si) => {
    const w = WEIGHTS[si % WEIGHTS.length]!;
    const amounts = splitByWeights(st.booked, w);
    const commissions = splitByWeights(st.commission, w);
    return amounts.map((amount, i): SalesLine => {
      const inv = stamp(i + 1);
      const due = new Date(Date.parse(inv) + 30 * 86400000)
        .toISOString().slice(0, 10);
      return { id: `sl-${st.employeeId.slice(4)}-${String(i + 1)}`,
        employeeId: st.employeeId,
        client: CLIENTS[(si * 3 + i) % CLIENTS.length]!,
        invoice: `INV-2026-${String(4100 + si * 10 + i)}`, amount,
        invoicedOn: inv, dueOn: due,
        seedPaidOn: i === 0 && due <= AS_OF ? due : null,
        commission: commissions[i]! };
    });
  });
}

export type LineState = "held" | "ready" | "released" | "cancelled";

export interface LineStatus {
  line: SalesLine;
  state: LineState;
  paidOn: string | null;
  cancelledOn: string | null;
  /** This line's share of what is held (0 once released or cancelled). */
  held: Fils;
  /** Its full held share, whatever the state. */
  heldShare: Fils;
  /** Cancelled: clawback at the plan rate on the sale. */
  clawback: Fils;
  /** Cancelled: how much of that the held share covers. */
  fromHeld: Fils;
  /** Cancelled: the rest, carried to a later statement (Art 25 caps). */
  carried: Fils;
}

export interface HoldBackInput {
  /** Share held, in basis points (0 = no hold-back). */
  bps: number;
  /** Client payments recorded by hand: line id to date. */
  paid: Readonly<Record<string, string>>;
  /** Lines signed off for release. */
  released: ReadonlySet<string>;
  /** Cancelled sales: line id to date. */
  cancelled: Readonly<Record<string, string>>;
}

export interface HoldBackView {
  employeeId: string;
  /** The statement's own figure; unchanged. */
  payable: Fils;
  lines: LineStatus[];
  /** Held until clients pay and the release is signed. */
  held: Fils;
  /** Held shares already released (they join the payable now). */
  released: Fils;
  /** Payable now: the statement figure less what is still held. */
  payableNow: Fils;
  /** Total of the cancelled lines' clawback beyond the held share. */
  carried: Fils;
}

/** The overlay for one statement. */
export function holdBackFor(st: CommissionStatement,
  lines: readonly SalesLine[], i: HoldBackInput): HoldBackView {
  const mine = lines.filter((l) => l.employeeId === st.employeeId);
  const bps = BigInt(Math.max(0, i.bps));
  const rows = mine.map((line): LineStatus => {
    const heldShare = mulDiv(line.commission, bps, 10000n, "HALF_UP");
    const paidOn = i.paid[line.id] ?? line.seedPaidOn;
    const cancelledOn = i.cancelled[line.id] ?? null;
    const cancelled = cancelledOn !== null;
    const state: LineState = cancelled ? "cancelled"
      : i.released.has(line.id) && paidOn !== null ? "released"
        : paidOn !== null ? "ready" : "held";
    const clawback = cancelled ? mulDiv(line.amount, CLAWBACK_BPS, 10000n,
      "HALF_UP") : fils(0n);
    const fromHeld = fils(clawback < heldShare ? clawback : heldShare);
    return { line, state, paidOn, cancelledOn, heldShare, clawback,
      held: state === "held" || state === "ready" ? heldShare : fils(0n),
      fromHeld, carried: fils(clawback - fromHeld) };
  });
  const pool = rows.reduce((n, r) => n + r.held, 0n);
  const held = fils(pool < st.payable ? pool : st.payable);
  const released = fils(rows.filter((r) => r.state === "released")
    .reduce((n, r) => n + r.heldShare, 0n));
  return { employeeId: st.employeeId, payable: st.payable, lines: rows,
    held, released, payableNow: fils(st.payable - held),
    carried: fils(rows.reduce((n, r) => n + r.carried, 0n)) };
}

/** Every statement's overlay. */
export function holdBackAll(c: DemoCompany, i: HoldBackInput)
  : HoldBackView[] {
  const lines = salesLines(c);
  return commissionPlan(c).statements.map((st) => holdBackFor(st, lines, i));
}

export const HOLDBACK_LEGAL = "A wage that is due cannot be held back. " +
  "Hold-back applies only where the written commission plan says " +
  "commission is earned when the client pays. Recovery of a clawback " +
  "from later pay stays inside the Article 25 caps (20 percent for " +
  "overpayments, 50 percent in all).";
