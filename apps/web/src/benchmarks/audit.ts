import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { BenchmarksAction } from "./state";

/**
 * The audit line for an import, a replace and a clear. A line says
 * what happened and how many bands; it never holds an amount, a grade
 * or a person's pay. The sample file is named as sample data.
 */
export function benchmarksAudit(a: BenchmarksAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who, s } = c;
  const to = { kind: "pay-bands", id: "pay-bands", label: "Pay bands" };
  if (a.type === "bm-clear") {
    return make("pay.benchmarks-cleared", "pay", to,
      `${who} cleared the imported pay bands.`);
  }
  const n = a.bands.length;
  const what = a.sample ? "the demo's sample pay bands (not market data)"
    : "pay bands from the client's own survey";
  if (a.mode === "replace" && s.benchmarks.bands.length > 0) {
    return make("pay.benchmarks-replaced", "pay", to,
      `${who} replaced the imported pay bands with ${what}: ${n} bands.`);
  }
  return make("pay.benchmarks-imported", "pay", to,
    `${who} imported ${what}: ${n} bands, ${a.mode === "append"
      ? "added to what was there" : "as the first set"}.`);
}
