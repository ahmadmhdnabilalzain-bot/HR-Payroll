import type { ContractCheck } from "../../demo/data/payroll-extras-types";
import type { PersonRow } from "../../demo/data/run-types";
import type { MessageKey } from "../../i18n/t";

/** One line of the pre-pay gate: pass or stop, with what it found. */
export interface GateCheck {
  id: string;
  label: string;
  /** Word-file key for the label; the page translates it when set. */
  labelKey?: MessageKey;
  pass: boolean;
  detail: string;
  /** Where to put it right: [section, ...rest] for hrefOf. */
  to: string[];
  /** A stop-level item shown as a big red flag when it does not
   * pass (24bk): the payment account of a person paid. */
  flag?: boolean;
}

export interface GateInput {
  /** Names of the people whose bank details hold the run back. */
  blocked: string[];
  people: readonly PersonRow[];
  filePeople: number;
  limitPct: number;
  limitText: string;
  correctionsWaiting: number;
  correctionsBooked: number;
  nextRun: string;
  contracts: ContractCheck;
  holds: number;
  /** People below their full month, and unexplained absences still
   * open (absence/impact.ts); null until the notice is ready. */
  notFull?: { people: number; decide: number; text: string };
  list(names: string[]): string;
}

const people = (n: number): string => `${n} ${n === 1 ? "person" : "people"}`;
const abs = (v: bigint): bigint => v < 0n ? -v : v;

/** People whose net moved past the limit, or who are new this month. */
export function overLimit(ps: readonly PersonRow[], pct: number)
  : PersonRow[] {
  const limit = BigInt(pct);
  return ps.filter((p) => p.prevNet === null ||
    abs(p.change) * 100n > limit * p.prevNet);
}

/** R15: the checks that must pass before pay goes out. */
export function gateChecks(g: GateInput): GateCheck[] {
  const big = overLimit(g.people, g.limitPct);
  const unexplained = big.filter((p) => p.reasons.length === 0);
  const mism = g.contracts.mismatches;
  return [
    { id: "iban", label: "Bank details for everyone paid",
      labelKey: "swPay.gateLabelBank",
      pass: g.blocked.length === 0, to: ["pay-run", "fix"], flag: true,
      detail: g.blocked.length === 0 ? `All ${g.filePeople} IBANs pass ` +
        "their check." : `${g.list(g.blocked)}: IBAN missing or ` +
        "mistyped." },
    { id: "variance", label: "Changes over the usual limit",
      labelKey: "swPay.gateLabelVariance",
      pass: unexplained.length === 0, to: ["pay-run", "review"],
      detail: big.length === 0 ? "No one's net pay moved more than " +
        `${g.limitText}.` : unexplained.length === 0
        ? `${people(big.length)} over ${g.limitPct}% or new; each has ` +
          "a reason."
        : `${g.list(unexplained.map((p) => p.name))}: over ` +
          `${g.limitPct}% with no reason.` },
    { id: "corrections", label: "Open pay corrections",
      labelKey: "swPay.gateLabelCorrections",
      pass: g.correctionsWaiting === 0, to: ["pay-run", "corrections"],
      detail: g.correctionsWaiting === 0 ? "None waiting. " +
        `${g.correctionsBooked} signed off earlier are paid in ${g.nextRun}.`
        : `${g.correctionsWaiting} waiting for a decision.` },
    { id: "contracts", label: "Pay matches each contract",
      pass: mism.length === 0, to: ["people"],
      detail: mism.length === 0 ? `All ${g.contracts.checked} payslips ` +
        "match their contract and grade band." : mism.map((m) =>
        `${m.name}: ${m.text}`).join(" ") },
    ...(g.notFull === undefined ? [] : [{ id: "not-full",
      label: "People not paid in full", pass: true,
      to: ["pay-run", "review"], detail: g.notFull.text }]),
    { id: "holds", label: "Salary holds", pass: true,
      to: ["pay-run", "gate", "holds"],
      detail: g.holds === 0 ? "No salary is held." : `${people(g.holds)} ` +
        "held by choice, marked do not pay." },
  ];
}
