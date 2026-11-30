import {
  CLOSE_STEP_IDS,
  closeChecklist,
  closeRollOpening,
  nextPeriod,
  type CloseChecklist,
  type CloseEvidence,
  type CloseRoll,
  type CloseStepId,
  type CloseTick,
  type CloseTbLine,
  type TrialBalance,
} from "@payroll/engine";
import type { Journal } from "../../ledger/derive";
import type { BooksEvent } from "../types";
import type { CloseEvent } from "./events";

/** The close events of the books log, oldest first. */
export const closeEvents = (log: readonly BooksEvent[])
  : (CloseEvent & { seq: number; by: string; on: string })[] =>
  log.filter((e): e is typeof e & CloseEvent => e.kind === "close-step" ||
    e.kind === "close-ask" || e.kind === "close-reopen" ||
    e.kind === "close-note");

/** Who ticked each step of a month, from the log (the last word wins). */
export function closeTicks(log: readonly BooksEvent[], period: string)
  : Partial<Record<CloseStepId, CloseTick>> {
  const out: Partial<Record<CloseStepId, CloseTick>> = {};
  for (const e of closeEvents(log)) {
    if (e.kind !== "close-step" || e.period !== period) continue;
    if (e.done) out[e.step] = { by: e.by, on: e.on};
    else delete out[e.step];
  }
  return out;
}

export const allManual = (): Record<CloseStepId, CloseEvidence> =>
  Object.fromEntries(CLOSE_STEP_IDS.map((s) => [s, "manual"])) as
    Record<CloseStepId, CloseEvidence>;

/** The checklist of a month from the log and the evidence given. */
export const checklistOf = (log: readonly BooksEvent[], period: string,
  evidence: Readonly<Record<CloseStepId, CloseEvidence>> = allManual())
  : CloseChecklist => closeChecklist({ period, evidence,
  ticks: closeTicks(log, period) });

/** A loose reading of another folder's events: kind and period only
 * (the recurring and integrity folders own their shapes). */
interface Loose { kind: string; period?: string; ok?: boolean;
  clean?: boolean; failed?: number; problems?: number }

const loose = (log: readonly BooksEvent[], kind: string, period: string)
  : Loose[] => (log as readonly unknown[] as Loose[]).filter((e) =>
  e.kind === kind && (e.period === undefined || e.period === period));

/** The recurring-run events of a month (none when the folder has made
 * none: the step then rests on a person's tick). */
export const recurringRuns = (log: readonly BooksEvent[], period: string)
  : number => loose(log, "recurring-run", period).length;

/** What the latest integrity run of a month found: null when none. */
export function integrityState(log: readonly BooksEvent[], period: string)
  : "pass" | "fail" | null {
  const runs = loose(log, "integrity-run", period);
  const last = runs[runs.length - 1];
  if (last === undefined) return null;
  const bad = last.ok === false || last.clean === false ||
    (last.failed ?? 0) > 0 || (last.problems ?? 0) > 0;
  return bad ? "fail" : "pass";
}

/** The closing balances of a month from the trial balance of every
 * journal posted up to the end of it. */
export function closingLines(journals: readonly Journal[], period: string,
  trial: (js: readonly Journal[]) => TrialBalance): CloseTbLine[] {
  const upTo = journals.filter((j) => j.period <= period);
  return trial(upTo).rows.flatMap((r) => r.accountCode === null ||
    r.type === null || r.closing === null ? []
    : [{ code: r.accountCode, type: r.type, closing: r.closing }]);
}

/** The month's own result: income and expense posted in it alone. */
export function periodResult(journals: readonly Journal[], period: string,
  typeOf: (code: string) => string | undefined): bigint {
  let net = 0n;
  for (const j of journals) {
    if (j.period !== period) continue;
    for (const l of j.lines) {
      const t = typeOf(l.account);
      if (t === "income" || t === "expense") net += l.credit - l.debit;
    }
  }
  return net;
}

export const rollOf = (period: string, lines: readonly CloseTbLine[])
  : CloseRoll => closeRollOpening(period, lines);

export { nextPeriod };
