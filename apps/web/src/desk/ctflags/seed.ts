import { fils } from "@payroll/engine";
import type { ExpenseLine } from "./flags";

/**
 * FICTIONAL sample lines, so the screen has something to show before
 * the ledger holds any line for these accounts. They are not posted
 * anywhere: nothing here touches the ledger, a trial balance or a tax
 * workings figure. Each carries `origin: "sample"` and the screen says
 * so. Odd fils on purpose: they exercise the half-up rounding.
 */
const s = (n: number, account: string, amount: bigint, on: string,
  tag: string | null = null): ExpenseLine => ({ id: `sample-${String(n)}`,
  ref: `SAMPLE-${String(n).padStart(2, "0")}`, account,
  amount: fils(amount), on, tag, origin: "sample" });

export const SAMPLE_LINES: readonly ExpenseLine[] = [
  s(1, "6230", 40000n, "2026-09-14"),
  s(2, "6230", 125050n, "2026-10-02"),
  s(3, "6510", 100000n, "2026-09-21"),
  s(4, "6510", 33333n, "2026-10-09"),
  s(5, "6520", 75000n, "2026-10-12"),
  s(6, "6530", 200000n, "2026-10-15"),
  s(7, "6210", 54000n, "2026-10-16"),
  s(8, "6510", -10001n, "2026-10-20"),
];
