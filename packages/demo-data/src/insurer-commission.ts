import { fils, mulDiv, type Fils } from "@payroll/engine";

/**
 * Commission statements for agents and brokers (insurer module
 * `commissions`). Imported by its own path
 * (`@payroll/demo-data/insurer-commission`); the barrel is frozen.
 *
 * FICTIONAL, and every sales figure and every rate is a SAMPLE: the
 * plan's rates, the premiums collected in October and the policies
 * cancelled. The payees are independent intermediaries (tied agents
 * and broker firms), not employees: a statement is a record of what the
 * company owes the payee under the written plan, paid outside the
 * salary run. A clawback is netted against the payee's later
 * commission and any balance is carried forward; it is never taken
 * from a salary and never called a deduction (register IP01, IN01).
 * No VAT or tax figure is worked out here (register IP04): the
 * statements say "not modelled".
 *
 * All money is whole fils, worked out with the engine's `mulDiv`.
 */

export const AGENT_MONTH = "2026-10";
export const AGENT_MONTH_TEXT = "October 2026";

export type BusinessLine = "motor" | "medical" | "property" | "travel";

export const BUSINESS_LINES: readonly { id: BusinessLine; label: string }[] =
  [{ id: "motor", label: "Motor" }, { id: "medical", label: "Medical" },
    { id: "property", label: "Property" }, { id: "travel", label: "Travel" }];

/** SAMPLE rates, in basis points of the premium collected. */
export const SAMPLE_RATE_BPS: Readonly<Record<BusinessLine, bigint>> = {
  motor: 800n, medical: 600n, property: 1200n, travel: 1500n,
};

/** SAMPLE default: a policy cancelled within this many days of its
 * start gives its commission back. The tenant's setting replaces it. */
export const DEFAULT_CLAWBACK_DAYS = 60;

export type PayeeKind = "agent" | "broker";

export interface Payee {
  id: string;
  name: string;
  kind: PayeeKind;
  /** The payee's licence or registration, as the company recorded it:
   * a free reference, never checked here. */
  reference: string;
}

/** FICTIONAL intermediaries. */
export const PAYEES: readonly Payee[] = [
  { id: "ag-001", name: "Rashid Mansoori", kind: "agent",
    reference: "AGT-0001 (sample)" },
  { id: "ag-002", name: "Hessa Kareem", kind: "agent",
    reference: "AGT-0002 (sample)" },
  { id: "ag-003", name: "Tariq Zaabi", kind: "agent",
    reference: "AGT-0003 (sample)" },
  { id: "ag-004", name: "Mona Farhan", kind: "agent",
    reference: "AGT-0004 (sample)" },
  { id: "br-001", name: "Gulf Shield Brokers", kind: "broker",
    reference: "BRK-0001 (sample)" },
  { id: "br-002", name: "Falcon Cover Brokerage", kind: "broker",
    reference: "BRK-0002 (sample)" },
  { id: "br-003", name: "Sahara Risk Partners", kind: "broker",
    reference: "BRK-0003 (sample)" },
];

/** SAMPLE premiums collected in October, whole AED, by payee and line. */
const COLLECTED_AED: Readonly<Record<string, Partial<Record<BusinessLine,
  bigint>>>> = {
  "ag-001": { motor: 182000n, medical: 64000n },
  "ag-002": { motor: 96000n, travel: 21000n },
  "ag-003": { property: 148000n, motor: 52000n },
  "ag-004": { medical: 88000n },
  "br-001": { motor: 640000n, medical: 410000n, property: 260000n },
  "br-002": { medical: 530000n, travel: 74000n },
  "br-003": { property: 390000n, motor: 215000n },
};

export interface Cancellation {
  /** The policy reference, fictional. */
  ref: string;
  line: BusinessLine;
  /** The premium given back to the policyholder, whole AED. */
  premiumAed: bigint;
  /** Days from the policy's start to its cancellation. */
  daysInForce: number;
  cancelledOn: string;
}

/** SAMPLE policies cancelled in October. */
const CANCELLED: Readonly<Record<string, readonly Cancellation[]>> = {
  "ag-001": [{ ref: "POL-10412", line: "motor", premiumAed: 7400n,
    daysInForce: 21, cancelledOn: "2026-10-09" }],
  "ag-003": [{ ref: "POL-10977", line: "property", premiumAed: 12500n,
    daysInForce: 48, cancelledOn: "2026-10-14" },
  { ref: "POL-11003", line: "motor", premiumAed: 5200n, daysInForce: 94,
    cancelledOn: "2026-10-20" }],
  "br-001": [{ ref: "POL-11120", line: "medical", premiumAed: 31000n,
    daysInForce: 33, cancelledOn: "2026-10-17" }],
  "br-002": [{ ref: "POL-11288", line: "travel", premiumAed: 9800n,
    daysInForce: 12, cancelledOn: "2026-10-22" }],
};

/** SAMPLE balances carried in from September: what the payee still
 * owes against later commission, whole AED. */
const CARRIED_IN_AED: Readonly<Record<string, bigint>> = {
  "ag-004": 2100n, "ag-002": 12000n,
};

export interface StatementLine {
  line: BusinessLine;
  label: string;
  premium: Fils;
  rateBps: bigint;
  commission: Fils;
}

export interface Clawback extends Cancellation {
  /** True when the policy was cancelled inside the window. */
  inWindow: boolean;
  premium: Fils;
  /** What is given back; zero when the cancellation is outside it. */
  amount: Fils;
}

export interface AgentStatement {
  payee: Payee;
  month: string;
  lines: StatementLine[];
  collected: Fils;
  commission: Fils;
  clawbacks: Clawback[];
  clawback: Fils;
  carriedIn: Fils;
  /** Commission less clawback less the balance carried in. */
  net: Fils;
  /** What the statement records as owed to the payee (never negative). */
  payable: Fils;
  /** A balance the payee still owes, carried to the next statement. */
  carriedOut: Fils;
}

const aed = (n: bigint): Fils => fils(n * 100n);
const line = (id: BusinessLine): string =>
  BUSINESS_LINES.find((l) => l.id === id)?.label ?? id;

/** One payee's statement for the month, under the sample plan. */
export function statementOf(payee: Payee,
  windowDays: number = DEFAULT_CLAWBACK_DAYS): AgentStatement {
  const collected = COLLECTED_AED[payee.id] ?? {};
  const lines: StatementLine[] = BUSINESS_LINES.flatMap((l) => {
    const p = collected[l.id];
    if (p === undefined) return [];
    const premium = aed(p);
    const rateBps = SAMPLE_RATE_BPS[l.id];
    return [{ line: l.id, label: l.label, premium, rateBps,
      commission: mulDiv(premium, rateBps, 10000n, "HALF_UP") }];
  });
  const commission = fils(lines.reduce((n, x) => n + x.commission, 0n));
  const clawbacks = (CANCELLED[payee.id] ?? []).map((c): Clawback => {
    const inWindow = c.daysInForce <= windowDays;
    const premium = aed(c.premiumAed);
    return { ...c, inWindow, premium, amount: inWindow
      ? mulDiv(premium, SAMPLE_RATE_BPS[c.line], 10000n, "HALF_UP")
      : fils(0n) };
  });
  const clawback = fils(clawbacks.reduce((n, x) => n + x.amount, 0n));
  const carriedIn = aed(CARRIED_IN_AED[payee.id] ?? 0n);
  const net = fils(commission - clawback - carriedIn);
  return { payee, month: AGENT_MONTH, lines,
    collected: fils(lines.reduce((n, x) => n + x.premium, 0n)),
    commission, clawbacks, clawback, carriedIn, net,
    payable: net > 0n ? net : fils(0n),
    carriedOut: net < 0n ? fils(-net) : fils(0n) };
}

export function agentStatements(windowDays: number = DEFAULT_CLAWBACK_DAYS)
  : AgentStatement[] {
  return PAYEES.map((p) => statementOf(p, windowDays));
}

export interface AgentTotals {
  count: number;
  collected: Fils;
  commission: Fils;
  clawback: Fils;
  payable: Fils;
  carriedOut: Fils;
}

export function agentTotals(rows: readonly AgentStatement[]): AgentTotals {
  const sum = (f: (s: AgentStatement) => Fils): Fils =>
    fils(rows.reduce((n, s) => n + f(s), 0n));
  return { count: rows.length, collected: sum((s) => s.collected),
    commission: sum((s) => s.commission), clawback: sum((s) => s.clawback),
    payable: sum((s) => s.payable), carriedOut: sum((s) => s.carriedOut) };
}

export const KIND_WORD: Readonly<Record<PayeeKind, string>> = {
  agent: "Agent", broker: "Broker",
};

export const LINE_WORD = line;

export const AGENT_BASIS = "Sample plan, entered by the company. Each " +
  "payee earns a rate on the premium collected in the month, by line of " +
  "business. A policy cancelled inside the window gives its commission " +
  "back: the amount is netted against the payee's later commission and " +
  "any balance is carried forward. It is never taken from a salary. " +
  "The premiums, the rates and the cancellations here are sample " +
  "figures, not from a policy system.";

export const AGENT_NOT_MODELLED = "VAT and tax on commission are not " +
  "modelled here.";
