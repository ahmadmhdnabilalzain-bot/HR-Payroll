import { checkManifest } from "./package";
import type {
  FundsReport,
  LineStatus,
  PackageManifest,
  StatusReport,
} from "./types";

/**
 * The demo channel's rules as plain functions (LEDGER 24cb). They are
 * the whole of the demo: no clock, no randomness, no memory, no network,
 * so the web demo (which cannot await a channel) and the sandbox channel
 * give one and the same answer for one manifest. Nothing here reaches a
 * bank, and none of it is evidence that any bank behaves this way.
 */
export interface DemoRule {
  rejectLines?: readonly number[] | undefined;
  fundsShort?: boolean | undefined;
}

/** Funds confirmation by the demo rule. */
export function demoFunds(m: PackageManifest, rule: DemoRule): FundsReport {
  checkManifest(m);
  return { state: rule.fundsShort === true ? "insufficient" : "confirmed",
    total: m.total, simulated: true };
}

/**
 * Per-payment status by the demo rule: every line is paid, except the
 * listed line numbers (rejected, `demo-rule`); when funds are short
 * every line is rejected with `no-funds`.
 */
export function demoLines(m: PackageManifest, rule: DemoRule):
  readonly LineStatus[] {
  checkManifest(m);
  const reject = new Set(rule.rejectLines ?? []);
  const short = rule.fundsShort === true;
  return m.lines.map((l): LineStatus => short
    ? { line: l.line, fils: l.fils, state: "rejected", reason: "no-funds" }
    : reject.has(l.line)
      ? { line: l.line, fils: l.fils, state: "rejected",
        reason: "demo-rule" }
      : { line: l.line, fils: l.fils, state: "paid", reason: "" });
}

export function demoStatus(reference: string, m: PackageManifest,
  rule: DemoRule): StatusReport {
  return { reference, final: true, lines: demoLines(m, rule) };
}

/** The demo's reference: from the file hash, no long digit run. */
export const demoReference = (fileHash: string): string =>
  `SBX-${fileHash.slice(0, 8).toUpperCase()}`;
