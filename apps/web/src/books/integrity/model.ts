import {
  checkBooksIntegrity,
  INTEGRITY_CODES,
  integritySchedule,
  type IntegrityCode,
  type IntegrityFrequency,
  type IntegrityInput,
  type IntegrityPeriod,
  type IntegrityReport,
} from "@payroll/engine";
import { accountsFor, type Mode } from "../../ledger/accounts";
import type { Journal } from "../../ledger/derive";
import {
  LISTED_PERIODS,
  periodItems,
  statusesOf,
  type AnyLog,
} from "../../ledger/periods";
import type { BooksEvent } from "../types";

type Run = Extract<BooksEvent, { kind: "integrity-run" }>;

/** "PR-0007" is number 7; a number that cannot be read is 0 (a gap). */
const numberOf = (n: string): number => {
  const m = /(\d+)$/.exec(n);
  return m === null ? 0 : Number(m[1]);
};

/** The month a signed move closed it, by the date of the decision. */
export function closeDates(ledgerLog: AnyLog): Map<string, string> {
  const items = periodItems(ledgerLog);
  const out = new Map<string, string>();
  for (const e of items) {
    if (e.kind !== "period-decide" || e.verdict !== "sign") continue;
    const ask = items.find((x) => x.kind === "period-ask" &&
      x.seq === e.of);
    if (ask?.kind === "period-ask" && ask.to === "closed") {
      out.set(ask.period, e.on);
    }
  }
  return out;
}

/** Everything the engine needs, from the live ledger. Pure. */
export function integrityInput(journals: readonly Journal[],
  ledgerLog: AnyLog, mode: Mode): IntegrityInput {
  const status = statusesOf(ledgerLog);
  const closed = closeDates(ledgerLog);
  const months = [...new Set([...LISTED_PERIODS,
    ...journals.map((j) => j.postingDate.slice(0, 7))])].sort();
  const periods: IntegrityPeriod[] = months.map((period) => ({ period,
    status: status(period), closedOn: closed.get(period) ?? null }));
  return { accounts: accountsFor(mode).map((a) => a.code), periods,
    journals: journals.map((j) => ({ id: j.id, series: j.series,
      number: numberOf(j.number), period: j.period,
      postingDate: j.postingDate, entryDate: j.entryDate,
      origin: j.origin, source: j.source, reverses: j.reverses,
      reversedBy: j.reversedBy, lines: j.lines.map((l) => ({
        account: l.account, debit: l.debit, credit: l.credit })) })) };
}

export const runIntegrity = (journals: readonly Journal[],
  ledgerLog: AnyLog, mode: Mode): IntegrityReport =>
  checkBooksIntegrity(integrityInput(journals, ledgerLog, mode));

/** Findings per check, ready for a run entry. */
export function countsOf(r: IntegrityReport)
  : Record<IntegrityCode, number> {
  return Object.fromEntries(r.checks.map((c) => [c.code, c.findings])) as
    Record<IntegrityCode, number>;
}

/** Past runs, newest first. */
export const runsOf = (log: readonly BooksEvent[]): Run[] =>
  log.filter((e): e is Run => e.kind === "integrity-run").reverse();

/** The schedule in force: the last setting, off until one is made. */
export function scheduleOf(log: readonly BooksEvent[])
  : IntegrityFrequency {
  for (let i = log.length - 1; i >= 0; i -= 1) {
    const e = log[i];
    if (e?.kind === "integrity-schedule") return e.frequency;
  }
  return "off";
}

/** Is a run due on `today`, from the schedule and the last run. */
export function dueOf(log: readonly BooksEvent[], today: string) {
  const last = runsOf(log)[0]?.on ?? null;
  return { frequency: scheduleOf(log), last,
    ...integritySchedule({ frequency: scheduleOf(log), lastRun: last,
      today }) };
}

export { INTEGRITY_CODES };
