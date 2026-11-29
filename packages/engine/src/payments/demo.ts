import { checkSums, type Sums } from "./package";
import type { FundsReport, LineStatus, StatusReport } from "./types";

/**
 * The demo channel's rules as plain functions (LEDGER 24cb). They need
 * only the count, total and numbered lines (no file hash), so the web
 * demo, which has no file bytes, can call them. They are
 * the whole of the demo: no clock, no randomness, no memory, no network,
 * so the web demo (which cannot await a channel) and the sandbox channel
 * give one and the same answer for one manifest. Nothing here reaches an
 * institution, and none of it is evidence that any institution behaves
 * this way.
 */
export interface DemoRule {
  rejectLines?: readonly number[] | undefined;
  fundsShort?: boolean | undefined;
}

/** Funds confirmation by the demo rule. */
export function demoFunds(m: Sums, rule: DemoRule): FundsReport {
  checkSums(m);
  return { state: rule.fundsShort === true ? "insufficient" : "confirmed",
    total: m.total, simulated: true };
}

/**
 * Per-payment status by the demo rule: every line is paid, except the
 * listed line numbers (rejected, `demo-rule`); when funds are short
 * every line is rejected with `no-funds`.
 */
export function demoLines(m: Sums, rule: DemoRule):
  readonly LineStatus[] {
  checkSums(m);
  const reject = new Set(rule.rejectLines ?? []);
  const short = rule.fundsShort === true;
  return m.lines.map((l): LineStatus => short
    ? { line: l.line, fils: l.fils, state: "rejected", reason: "no-funds" }
    : reject.has(l.line)
      ? { line: l.line, fils: l.fils, state: "rejected",
        reason: "demo-rule" }
      : { line: l.line, fils: l.fils, state: "paid", reason: "" });
}

export function demoStatus(reference: string, m: Sums,
  rule: DemoRule): StatusReport {
  return { reference, final: true, lines: demoLines(m, rule) };
}

/** The demo's reference: from the file hash, no long digit run. */
export const demoReference = (fileHash: string): string =>
  `SBX-${fileHash.slice(0, 8).toUpperCase()}`;
