import { fils, type Fils } from "@payroll/engine";
import { pastMonthSlips } from "./pay";
import { expectedItems, type ExpectedKind, type ReconPeriod } from "./recon";
import type { DemoCompany } from "./types";

/**
 * What "Payroll expected" is made of, each part taken from the run:
 * the net pay of every payslip, less the pay held out of the salary
 * file (no bank account yet), gives the salary file; the signed-off
 * expense claims and the leaver's final settlement are paid beside it.
 * The parts add to the expected figure to the fils (a test holds it).
 */
export interface ExpectedTie {
  /** Net pay of every payslip on the month's run. */
  net: Fils;
  /** Net pay held out of the file, and by how many people. */
  held: Fils;
  heldPeople: number;
  /** The salary file: net less held. */
  file: Fils;
  filePeople: number;
  claims: Fils;
  claimCount: number;
  settlement: Fils;
  settlementCount: number;
  /** File, claims and settlement together: the screen's figure. */
  expected: Fils;
}

export function expectedTie(c: DemoCompany, period: ReconPeriod)
  : ExpectedTie {
  const items = expectedItems(c, period);
  const sum = (k: ExpectedKind): bigint => items.filter((x) =>
    x.kind === k).reduce((n, x) => n + x.amount, 0n);
  const nets = period === "2026-10"
    ? c.payRun.payslips.map((s) => s.payslip.net)
    : pastMonthSlips(c, 9).map((s) => s.payslip.net);
  const net = nets.reduce((n, x) => n + x, 0n);
  const file = sum("salary");
  const filePeople = items.filter((x) => x.kind === "salary").length;
  const claims = sum("expense");
  const settlement = sum("settlement");
  return { net: fils(net), held: fils(net - file),
    heldPeople: nets.length - filePeople, file: fils(file), filePeople,
    claims: fils(claims),
    claimCount: items.filter((x) => x.kind === "expense").length,
    settlement: fils(settlement),
    settlementCount: items.filter((x) => x.kind === "settlement").length,
    expected: fils(file + claims + settlement) };
}
