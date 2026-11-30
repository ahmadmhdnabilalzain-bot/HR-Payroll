import type { HandoffLine, InvoiceDraftHandoff, RoundingMode }
  from "./handoff";
import { monthOf } from "./dates";
import type { BillEntry, BillProject, PersonInfo } from "./types";

/**
 * Billable hours and money for a project, pure and exact. Hours are
 * whole minutes; money is integer fils; the only division is "minutes
 * times the hourly rate over 60", and the project's rounding mode says
 * how its remainder is settled. Nothing here reads a clock or a store.
 */

/** `num / den` for a non-negative `num`, rounded by `mode`. */
export function roundDiv(num: number, den: number, mode: RoundingMode):
  number {
  const q = Math.floor(num / den);
  const r = num - q * den;
  if (r === 0 || mode === "down") return q;
  if (mode === "up") return q + 1;
  const twice = r * 2;
  if (twice !== den) return twice > den ? q + 1 : q;
  return mode === "half-up" || q % 2 === 1 ? q + 1 : q;
}

/** What `minutes` at `rateFils` an hour comes to, in fils. */
export const amountFor = (minutes: number, rateFils: number,
  mode: RoundingMode): number => roundDiv(minutes * rateFils, 60, mode);

/** Hours to two decimals for reading ("7.5", "7.58"); never summed. */
export function hoursOf(minutes: number): number {
  return roundDiv(minutes * 100, 60, "half-up") / 100;
}

export type RateFrom = "person" | "role";

/** The rate that applies to a person on a project, or null. */
export function rateFor(p: BillProject, who: PersonInfo):
  { rateFils: number; from: RateFrom } | null {
  const own = p.rates.people[who.id];
  if (own !== undefined) return { rateFils: own, from: "person" };
  const role = p.rates.roles[who.jobKey];
  return role === undefined ? null : { rateFils: role, from: "role" };
}

export const sheetKey = (employeeId: string, period: string): string =>
  `${employeeId}|${period}`;

export interface Basis {
  period: string;
  /** Count only hours on a sheet someone has signed off. */
  signedOnly: boolean;
  /** Whether a person's sheet for the month is signed off. */
  signed(employeeId: string, period: string): boolean;
  person(employeeId: string): PersonInfo;
}

export interface LineCalc {
  employeeId: string;
  jobKey: string;
  minutes: number;
  rateFils: number | null;
  rateFrom: RateFrom | null;
  amountFils: number;
  entryIds: string[];
}

export interface Billable {
  lines: LineCalc[];
  /** Minutes counted as billable under the basis. */
  billableMinutes: number;
  /** Billable minutes left out because the sheet is not signed off. */
  waitingMinutes: number;
  /** Minutes marked not billable (counted whatever the sign-off). */
  nonBillableMinutes: number;
  /** Counted billable minutes of people with no rate. */
  unpricedMinutes: number;
  totalFils: number;
}

/** The billable lines of one project for one month. */
export function billable(p: BillProject, entries: readonly BillEntry[],
  b: Basis): Billable {
  const mine = entries.filter((e) => e.projectId === p.id &&
    monthOf(e.date) === b.period);
  const by = new Map<string, BillEntry[]>();
  let waiting = 0;
  let non = 0;
  for (const e of mine) {
    if (!e.billable) { non += e.minutes; continue; }
    if (b.signedOnly && !b.signed(e.employeeId, b.period)) {
      waiting += e.minutes;
      continue;
    }
    by.set(e.employeeId, [...(by.get(e.employeeId) ?? []), e]);
  }
  const lines: LineCalc[] = [...by.entries()].map(([id, es]) => {
    const who = b.person(id);
    const rate = rateFor(p, who);
    const minutes = es.reduce((n, e) => n + e.minutes, 0);
    return { employeeId: id, jobKey: who.jobKey, minutes,
      rateFils: rate?.rateFils ?? null, rateFrom: rate?.from ?? null,
      amountFils: rate === null ? 0
        : amountFor(minutes, rate.rateFils, p.rounding),
      entryIds: es.map((e) => e.id).sort() };
  }).sort((a, c) => a.employeeId.localeCompare(c.employeeId));
  return { lines,
    billableMinutes: lines.reduce((n, l) => n + l.minutes, 0),
    waitingMinutes: waiting, nonBillableMinutes: non,
    unpricedMinutes: lines.filter((l) => l.rateFils === null)
      .reduce((n, l) => n + l.minutes, 0),
    totalFils: lines.reduce((n, l) => n + l.amountFils, 0) };
}

/** Hours used against the budget: all billable time, any month, any
 * sign-off (the client's budget is what was worked, not what was
 * invoiced). */
export const usedMinutes = (p: BillProject, entries: readonly BillEntry[]):
  number => entries.filter((e) => e.projectId === p.id && e.billable)
  .reduce((n, e) => n + e.minutes, 0);

export interface DraftFrom {
  id: string;
  client: { id: string; name: string };
  projectName: string;
  by: string;
  on: string;
}

/**
 * The draft hand-over record for one project and month, or null when no
 * priced hour is counted. People with no rate are left out (their hours
 * stay visible on the project page, flagged), never priced at zero.
 */
export function buildDraft(p: BillProject, entries: readonly BillEntry[],
  b: Basis, from: DraftFrom): InvoiceDraftHandoff | null {
  const lines: HandoffLine[] = billable(p, entries, b).lines
    .flatMap((l) => l.rateFils === null ? [] : [{ person: l.employeeId,
      minutes: l.minutes, hours: hoursOf(l.minutes), rateFils: l.rateFils,
      amountFils: l.amountFils, entryIds: l.entryIds }]);
  if (lines.length === 0) return null;
  return { id: from.id, client: from.client,
    project: { id: p.id, name: from.projectName }, period: b.period,
    currency: "AED", rounding: p.rounding, lines,
    totalFils: lines.reduce((n, l) => n + l.amountFils, 0), tax: null,
    status: "draft", signedOffOnly: b.signedOnly, createdBy: from.by,
    createdOn: from.on, handedBy: null, handedOn: null, withdrawnBy: null,
    withdrawnOn: null };
}
