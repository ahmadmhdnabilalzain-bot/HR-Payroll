import { fils } from "../money";
import { checkSums, type Sums } from "./package";
import type {
  BankResultLine,
  FundsReport,
  LineStatus,
  SentBatch,
  StatusReport,
} from "./types";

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

/**
 * The Demo channel's result lines for a sent batch (salary file or
 * supplier batch). Lines are named by their own line numbers: every
 * line comes back paid, except `rejectLines` (rejected, code
 * DEMO-RULE) and `dropLines` (left out of the result, so they read as
 * missing); with `fundsShort` every line is rejected with NO-FUNDS;
 * `extra` adds one line that was never sent (it reads as unexpected).
 * Still no clock, no randomness, no memory, no network.
 */
export interface DemoResultRule extends DemoRule {
  dropLines?: readonly number[] | undefined;
  extra?: boolean | undefined;
}

export const DEMO_CODES = { rule: "DEMO-RULE", funds: "NO-FUNDS" } as const;

export function demoBankResult(sent: SentBatch, rule: DemoResultRule)
  : BankResultLine[] {
  const reject = new Set(rule.rejectLines ?? []);
  const drop = new Set(rule.dropLines ?? []);
  const short = rule.fundsShort === true;
  const out = sent.lines.filter((l) => !drop.has(l.line)).map((l):
  BankResultLine => {
    const code = short ? DEMO_CODES.funds : reject.has(l.line)
      ? DEMO_CODES.rule : "";
    return { reference: l.reference, account: l.account, fils: l.fils,
      state: code === "" ? "paid" : "rejected", code };
  });
  const first = sent.lines[0];
  if (rule.extra === true && first !== undefined) {
    out.push({ reference: `${sent.batchId.slice(0, 14)}-X1`,
      account: first.account, fils: fils(100n), state: "paid", code: "" });
  }
  return out;
}
