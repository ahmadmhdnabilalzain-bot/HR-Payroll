import type { PayRunProblem, RunAttention } from "@payroll/contract";
import { fils } from "@payroll/engine";
import { toMoney } from "../db/money";
import type { ComputedPayslip } from "./compute";
import { sharedAccountPeople } from "./payee-account";
import { inputsOf } from "./run-input";
import type { RunSnapshot } from "./run-types";

/**
 * Pure: what a run shows its signers beyond the totals (LEDGER 24bo).
 * `stop` items block the sign-off until they are resolved; `review`
 * items are listed so the second person sees them. Counts and codes
 * only: never a name, an account or an amount of one person.
 */
export interface AttentionInput {
  payslips: readonly ComputedPayslip[];
  uncomputed: readonly PayRunProblem[];
  snapshot: RunSnapshot;
}

/** Days still waiting for HR's decision, over the people of the run. */
export const undecidedDays = (s: RunSnapshot): number =>
  s.employees.reduce((n, e) => n + (inputsOf(e).unexplained?.length ?? 0),
    0);

export function attentionOf(i: AttentionInput): RunAttention[] {
  const out: RunAttention[] = [];
  const held = i.payslips.filter((p) => p.held !== null).length;
  if (held > 0) out.push({ code: "HELD_PAYEES", level: "stop",
    count: held });
  const people = new Set(i.uncomputed.map((p) => p.employeeId)).size;
  if (people > 0) out.push({ code: "PEOPLE_NOT_COMPUTED", level: "stop",
    count: people });
  const days = undecidedDays(i.snapshot);
  if (days > 0) out.push({ code: "ABSENCE_UNDECIDED", level: "stop",
    count: days });
  const shared = sharedAccountPeople(i.snapshot.employees);
  if (shared > 0) out.push({ code: "SHARED_ACCOUNTS", level: "review",
    count: shared });
  const typed = i.payslips.flatMap((p) =>
    p.lines.filter((l) => l.kind === "one-off"));
  if (typed.length > 0) {
    out.push({ code: "ONE_OFFS_TYPED", level: "review",
      count: typed.length,
      amount: toMoney(fils(typed.reduce((n, l) => n + l.amount, 0n))) });
  }
  return out;
}

/** The stop items of an attention list. */
export const stops = (a: readonly RunAttention[]): RunAttention[] =>
  a.filter((x) => x.level === "stop");
